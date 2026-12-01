import { supabase } from './supabase.js'
import { registrarEventoAuditoria } from './auditoriaService.js'
import { validarCorreoInstitucional } from '../utils/validators.js'
import { enviarCorreoInvitacion, enviarCorreosInvitacion } from './emailService.js'
import { escaparHtml, sanitizarContenidoUsuario } from './proteccionWebService.js'
import { MAX_INVITACIONES_POR_ENVIO } from '../utils/correosInvitacion.js'

const ALFABETO_CODIGO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

// Los UUID pertenecen a Supabase; nunca deben caer al modo de ejemplos locales.
const esIdRemoto = (id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id || '')
const falloPersistencia = (error) => ({ success: false, error: error?.message || 'No se pudo completar la operación en el servidor. Intenta nuevamente.' })

async function guardarFila(consulta) {
  try {
    const { data, error } = await consulta.select().maybeSingle()
    if (error) return falloPersistencia(error)
    if (!data) return { success: false, error: 'El registro no existe o no tienes permiso para modificarlo.' }
    return { success: true, data }
  } catch (error) {
    return falloPersistencia(error)
  }
}

export function generarCodigoAula() {
  let codigo = ''
  for (let i = 0; i < 8; i++) {
    const randomIndex = Math.floor(Math.random() * ALFABETO_CODIGO.length)
    codigo += ALFABETO_CODIGO[randomIndex]
  }
  return codigo
}

// Persistencia en localStorage para que las pruebas locales no se pierdan al recargar (F5)
const STORAGE_AULAS = 'sensor_pulso_aulas_locales'
const STORAGE_AULA_ESTUDIANTES = 'sensor_pulso_aula_estudiantes_locales'
const STORAGE_CURSOS = 'sensor_pulso_cursos_locales'
const STORAGE_CURSO_ESTUDIANTES = 'sensor_pulso_curso_estudiantes_locales'
const STORAGE_INVITACIONES = 'sensor_pulso_invitaciones_aulas_locales'
const STORAGE_EVALUACIONES = 'sensor_pulso_evaluaciones_locales'
const STORAGE_INTENTOS_EVALUACIONES = 'sensor_pulso_intentos_evaluaciones_locales'

function cargarDeStorage(key, porDefecto) {
  if (typeof window === 'undefined' || !window.localStorage) return porDefecto
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : porDefecto
  } catch (_) {
    return porDefecto
  }
}

function guardarEnStorage(key, data) {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch (_) {}
}

// Aulas locales
let aulasLocales = cargarDeStorage(STORAGE_AULAS, [
  {
    id: 'aula-001',
    profesor_id: '00000000-0000-0000-0000-000000000001',
    profesor_nombre: 'Administrador Inicial',
    nombre: 'Fisiología Cardíaca 2026',
    descripcion: 'Grupo práctico de medición de pulso y saturación de oxígeno con ESP32.',
    codigo: 'K8M3X9P2',
    codigo_activo: true,
    max_estudiantes: 100,
    creado_en: '2026-10-28T10:00:00Z'
  },
  {
    id: 'aula-002',
    profesor_id: '00000000-0000-0000-0000-000000000002',
    profesor_nombre: 'Docente de Ciencias',
    nombre: 'Bioingeniería y Señales Médicas',
    descripcion: 'Análisis de señales PPG y detección de picos en tiempo real.',
    codigo: 'R4W7Y2N8',
    codigo_activo: true,
    max_estudiantes: 100,
    creado_en: '2026-10-29T14:30:00Z'
  }
])

// Estudiantes inscritos en aulas
let aulaEstudiantesLocales = cargarDeStorage(STORAGE_AULA_ESTUDIANTES, [
  { aula_id: 'aula-001', usuario_id: '00000000-0000-0000-0000-000000000003', nombre: 'Constanza Morales', correo: 'cmorales@alu.unach.cl', estado: 'activo' },
  { aula_id: 'aula-001', usuario_id: '00000000-0000-0000-0000-000000000004', nombre: 'Matías Silva', correo: 'msilva@alu.unach.cl', estado: 'activo' }
])

// Cursos dentro de las aulas (RF101)
let cursosLocales = cargarDeStorage(STORAGE_CURSOS, [
  { id: 'curso-01', aula_id: 'aula-001', nombre: 'Sección 1 - Taller de Señales', creado_en: '2026-10-29T10:00:00Z' },
  { id: 'curso-02', aula_id: 'aula-001', nombre: 'Sección 2 - Práctica con Sensores', creado_en: '2026-10-29T10:30:00Z' }
])

// Estudiantes asignados a cada curso
let cursoEstudiantesLocales = cargarDeStorage(STORAGE_CURSO_ESTUDIANTES, [
  { curso_id: 'curso-01', aula_id: 'aula-001', usuario_id: '00000000-0000-0000-0000-000000000003' },
  { curso_id: 'curso-01', aula_id: 'aula-001', usuario_id: '00000000-0000-0000-0000-000000000004' },
  { curso_id: 'curso-02', aula_id: 'aula-001', usuario_id: '00000000-0000-0000-0000-000000000003' }
])

// Invitaciones por correo (RF100)
let invitacionesLocales = cargarDeStorage(STORAGE_INVITACIONES, [])

// Evaluaciones del aula (RF103 / RF104)
let evaluacionesLocales = cargarDeStorage(STORAGE_EVALUACIONES, [
  {
    id: 'eval-001',
    aula_id: 'aula-001',
    titulo: 'Evaluación Práctica: Medición de Pulso y SpO2 en Reposo',
    descripcion: 'Prueba práctica de adquisición de señal fotopletismográfica, cálculo de frecuencia cardíaca e interpretación de saturación de oxígeno con sensor MAX30102.',
    tiempo_limite_minutos: 45,
    activa: true,
    preguntas_count: 5,
    creada_en: '2026-11-01T10:00:00Z'
  },
  {
    id: 'eval-002',
    aula_id: 'aula-001',
    titulo: 'Control Teórico: Ciberseguridad y Privacidad en Dispositivos IoT Médicos',
    descripcion: 'Evaluación de conceptos de cifrado AES-GCM, autenticación segura y cumplimiento de normativas de salud en telemetría inalámbrica.',
    tiempo_limite_minutos: 30,
    activa: true,
    preguntas_count: 8,
    creada_en: '2026-11-03T14:30:00Z'
  }
])

// Intentos de evaluaciones (RF117: Visibilidad docente sin datos de salud)
let intentosEvaluacionesLocales = cargarDeStorage(STORAGE_INTENTOS_EVALUACIONES, [
  {
    id: 'intento-001',
    aula_id: 'aula-001',
    evaluacion_id: 'eval-001',
    usuario_id: '00000000-0000-0000-0000-000000000003',
    estudiante_nombre: 'Constanza Morales',
    estudiante_correo: 'cmorales@alu.unach.cl',
    puntaje: 90.0,
    puntaje_maximo: 100.0,
    porcentaje: 90.0,
    nivel: 'logrado',
    inicio: '2026-11-04T11:00:00Z',
    fin: '2026-11-04T11:35:00Z',
    respuestas: [
      { pregunta_id: 'p-1', pregunta: 'Longitud de onda infrarroja del sensor MAX30102', respuesta: '880 nm', es_correcta: true, puntaje: 20 },
      { pregunta_id: 'p-2', pregunta: 'Componente que absorbe mayor luz infrarroja', respuesta: 'Oxihemoglobina (HbO2)', es_correcta: true, puntaje: 20 },
      { pregunta_id: 'p-3', pregunta: 'Calculo del indice de perfusion (PI)', respuesta: 'Relacion entre componente pulsatil AC y continuo DC', es_correcta: true, puntaje: 20 },
      { pregunta_id: 'p-4', pregunta: 'Rango normocardico segun la AHA en reposo', respuesta: '60 a 100 BPM', es_correcta: true, puntaje: 20 },
      { pregunta_id: 'p-5', pregunta: 'Definicion de hipoxia leve en SpO2', respuesta: '90% a 94%', es_correcta: false, puntaje: 10 }
    ],
    medicion: {
      id: 'med-eval-001',
      bpm: 72.5,
      spo2: 98.2,
      indicePerfusion: 4.8,
      dentroDeRango: true,
      fecha: '2026-11-04T11:20:00Z',
      frecuenciaHz: 100,
      muestrasPpg: [0.15, 0.25, 0.55, 0.9, 0.98, 0.75, 0.45, 0.3, 0.38, 0.25, 0.18, 0.15]
    }
  },
  {
    id: 'intento-002',
    aula_id: 'aula-001',
    evaluacion_id: 'eval-001',
    usuario_id: '00000000-0000-0000-0000-000000000004',
    estudiante_nombre: 'Matias Silva',
    estudiante_correo: 'msilva@alu.unach.cl',
    puntaje: 70.0,
    puntaje_maximo: 100.0,
    porcentaje: 70.0,
    nivel: 'medianamente_logrado',
    inicio: '2026-11-04T11:05:00Z',
    fin: '2026-11-04T11:38:00Z',
    respuestas: [
      { pregunta_id: 'p-1', pregunta: 'Longitud de onda infrarroja del sensor MAX30102', respuesta: '880 nm', es_correcta: true, puntaje: 20 },
      { pregunta_id: 'p-2', pregunta: 'Componente que absorbe mayor luz infrarroja', respuesta: 'Hemoglobina desoxigenada (Hb)', es_correcta: false, puntaje: 0 },
      { pregunta_id: 'p-3', pregunta: 'Calculo del indice de perfusion (PI)', respuesta: 'Relacion entre componente pulsatil AC y continuo DC', es_correcta: true, puntaje: 20 },
      { pregunta_id: 'p-4', pregunta: 'Rango normocardico segun la AHA en reposo', respuesta: '60 a 100 BPM', es_correcta: true, puntaje: 20 },
      { pregunta_id: 'p-5', pregunta: 'Definicion de hipoxia leve en SpO2', respuesta: 'Menor a 85%', es_correcta: false, puntaje: 10 }
    ],
    medicion: {
      id: 'med-eval-002',
      bpm: 76.0,
      spo2: 97.0,
      indicePerfusion: 4.2,
      dentroDeRango: true,
      fecha: '2026-11-04T11:35:00Z',
      frecuenciaHz: 100,
      muestrasPpg: [0.12, 0.22, 0.5, 0.88, 0.95, 0.72, 0.42, 0.28, 0.36, 0.22, 0.16, 0.13]
    }
  }
])

/**
 * Obtener aulas
 */
/**
 * RF103: Obtener datos de una sola aula por su ID y validar permisos de acceso.
 * Criterio de aceptación: Solo entra el profesor dueño o el admin.
 */
export async function obtenerAulaPorId(aulaId, { usuarioId, esAdmin } = {}) {
  if (!aulaId) return { success: false, error: 'ID de aula no proporcionado.' }

  let aula = null

  // Para aulas reales, la base de datos es la fuente de verdad.
  if (esIdRemoto(aulaId)) try {
    const { data, error } = await supabase
      .from('aulas')
      .select('*, perfiles:profesor_id(nombre, correo)')
      .eq('id', aulaId)
      .maybeSingle()

    if (error) return falloPersistencia(error)
    if (data) {
      aula = {
        ...data,
        profesor_nombre: data.perfiles?.nombre || 'Docente'
      }
    }
  } catch (error) { return falloPersistencia(error) }

  // Los ejemplos con identificadores locales se mantienen separados de Supabase.
  if (!esIdRemoto(aulaId)) {
    aula = aulasLocales.find(a => a.id === aulaId)
  }

  if (!aula) {
    return { success: false, error: 'El aula solicitada no existe o fue archivada.' }
  }

  // 3. Criterio de aceptación estricto RF103: Solo entra el profesor dueño o el admin
  if (usuarioId && !esAdmin && aula.profesor_id !== usuarioId) {
    return {
      success: false,
      error: 'Acceso no autorizado: Solo el profesor titular o un administrador pueden acceder a esta aula.',
      noAutorizado: true
    }
  }

  return { success: true, data: aula }
}

/**
 * RF103 / RF105: Obtener evaluaciones asociadas al aula (datos reales de Supabase / creadas)
 */
/**
 * RF103 / RF104: Obtener evaluaciones asociadas al aula con sus asignaciones reales
 */
export async function obtenerEvaluacionesAula(aulaId) {
  try {
  if (!aulaId) return { success: true, data: [] }

  // Ordena el estado de las evaluaciones en vivo con inicio programado cuya hora ya llegó
  try { await supabase.rpc('activar_evaluaciones_programadas') } catch (_) { /* migración aún no aplicada */ }

  const { data, error } = await supabase
    .from('evaluaciones')
    .select('*, asignaciones:evaluacion_asignaciones(*)')
    .eq('aula_id', aulaId)
    .order('creado_en', { ascending: false })

  if (error) {
    return { success: false, error: error.message, data: [] }
  }

  return {
    success: true,
    data: (data || []).map(evaluacion => ({
      ...evaluacion,
      activa: ['programada', 'en_curso'].includes(evaluacion.estado),
      creada_en: evaluacion.creado_en
    }))
  }

  } catch (error) { return { ...falloPersistencia(error), data: [] } }
}

export async function obtenerAulas({ usuarioId, usuarioCorreo, esAdmin, esProfesor }) {
  if (!usuarioId) return { success: false, data: [], error: 'Debes iniciar sesión para consultar tus aulas.' }
  if (esIdRemoto(usuarioId)) try {
    let query = supabase.from('aulas').select('*').order('creado_en', { ascending: false })
    if (!esAdmin && esProfesor) {
      query = query.eq('profesor_id', usuarioId)
    }
    const { data, error } = await query
    if (error) return { ...falloPersistencia(error), data: [] }
    return { success: true, data: data || [] }
  } catch (error) { return { ...falloPersistencia(error), data: [] } }

  if (esAdmin) {
    return { success: true, data: [...aulasLocales] }
  } else if (esProfesor) {
    return { success: true, data: aulasLocales.filter(a => a.profesor_id === usuarioId) }
  } else {
    const misAulasIds = aulaEstudiantesLocales
      .filter(i => (
        (usuarioId && i.usuario_id === usuarioId) ||
        (usuarioCorreo && i.correo && i.correo.toLowerCase() === usuarioCorreo.toLowerCase())
      ) && i.estado === 'activo')
      .map(i => i.aula_id)
    return { success: true, data: aulasLocales.filter(a => misAulasIds.includes(a.id)) }
  }
}

/**
 * Crear aula
 */
export async function crearAula({ nombre, descripcion, profesorId, profesorNombre, tienePermiso }) {
  if (!profesorId) return { success: false, error: 'Debes iniciar sesión para crear un aula.' }
  if (!tienePermiso) {
    return { success: false, error: 'Permiso denegado: No cuentas con autorización para crear aulas virtuales.' }
  }
  if (!nombre || !nombre.trim()) {
    return { success: false, error: 'El nombre del aula es obligatorio.' }
  }

  let codigo = generarCodigoAula()
  let intentos = 0
  while (aulasLocales.some(a => a.codigo === codigo) && intentos < 10) {
    codigo = generarCodigoAula()
    intentos++
  }

  const nuevaAula = {
    id: `aula-${Date.now()}`,
    profesor_id: profesorId,
    profesor_nombre: escaparHtml(sanitizarContenidoUsuario(profesorNombre || 'Profesor', 100)),
    nombre: escaparHtml(sanitizarContenidoUsuario(nombre.trim(), 100)),
    descripcion: escaparHtml(sanitizarContenidoUsuario(descripcion || '', 500)),
    codigo: codigo,
    codigo_activo: true,
    max_estudiantes: 100,
    creado_en: new Date().toISOString()
  }

  if (esIdRemoto(profesorId)) {
    return guardarFila(supabase.from('aulas').insert({
      profesor_id: profesorId,
      nombre: nuevaAula.nombre,
      descripcion: nuevaAula.descripcion,
      codigo: nuevaAula.codigo
    }))
  }

  aulasLocales.unshift(nuevaAula)
  guardarEnStorage(STORAGE_AULAS, aulasLocales)
  return { success: true, data: nuevaAula }
}

// ==========================================
// RF100: CÓDIGO DE AULA, INVITACIÓN Y UNIÓN
// ==========================================

/**
 * RF100: El estudiante ingresa el código a mano para unirse al aula.
 * Criterios de aceptación:
 * - Con código válido el estudiante entra al aula.
 * - Un código desactivado o regenerado deja de servir.
 */
export async function unirseAulaPorCodigo({ codigo, usuarioId, usuarioNombre, usuarioCorreo }) {
  if (!codigo || !codigo.trim()) {
    return { success: false, error: 'Por favor ingresa un código de aula.' }
  }

  const codigoNormalizado = codigo.trim().toUpperCase()

  // Una cuenta real siempre valida su inscripción en el servidor.
  const aula = !esIdRemoto(usuarioId) && aulasLocales.find(a => !esIdRemoto(a.id) && a.codigo === codigoNormalizado)

  if (aula) {
    // Criterio de aceptación: Un código desactivado deja de servir
    if (!aula.codigo_activo) {
      return { 
        success: false, 
        error: 'Este código de aula ha sido desactivado temporalmente por el profesor.' 
      }
    }

    // Verificar si ya está inscrito (por ID o por Correo)
    const yaInscrito = aulaEstudiantesLocales.some(
      e => e.aula_id === aula.id && (
        (usuarioId && e.usuario_id === usuarioId) ||
        (usuarioCorreo && e.correo && e.correo.toLowerCase() === usuarioCorreo.toLowerCase())
      ) && e.estado === 'activo'
    )
    if (yaInscrito) {
      return { success: false, error: 'Ya te encuentras inscrito en esta aula.' }
    }

    // Verificar límite de capacidad
    const inscritosActuales = aulaEstudiantesLocales.filter(e => e.aula_id === aula.id && e.estado === 'activo').length
    if (inscritosActuales >= (aula.max_estudiantes || 100)) {
      return { success: false, error: 'El aula ha alcanzado su capacidad máxima de estudiantes.' }
    }

    // Inscribir estudiante
    const nuevoEstudiante = {
      aula_id: aula.id,
      usuario_id: usuarioId,
      nombre: usuarioNombre || 'Estudiante',
      correo: usuarioCorreo || '',
      estado: 'activo',
      inscrito_en: new Date().toISOString()
    }

    aulaEstudiantesLocales.push(nuevoEstudiante)
    guardarEnStorage(STORAGE_AULA_ESTUDIANTES, aulaEstudiantesLocales)

    return { 
      success: true, 
      message: `¡Te has incorporado exitosamente a "${aula.nombre}"!`, 
      aula 
    }
  }

  // 2. Si no estaba en memoria local, intentar con Supabase RPC
  try {
    const { data, error } = await supabase.rpc('unirse_a_aula', { p_codigo: codigoNormalizado })
    if (error) return falloPersistencia(error)
    if (!error && data) {
      return { success: true, message: '¡Te has unido exitosamente al aula!' }
    }
  } catch (error) { return falloPersistencia(error) }

  return { 
    success: false, 
    error: 'El código ingresado no existe o fue regenerado por el profesor. Verifica con tu docente.' 
  }
}

/**
 * RF100: El profesor activa o desactiva el código de acceso del aula
 */
export async function alternarEstadoCodigoAula({ aulaId, profesorId, esAdmin }) {
  const resultado = await obtenerAulaPorId(aulaId, { usuarioId: profesorId, esAdmin })
  if (!resultado.success) return resultado
  const aula = resultado.data
  if (!aula) return { success: false, error: 'Aula no encontrada.' }
  if (!esAdmin && aula.profesor_id !== profesorId) {
    return { success: false, error: 'No tienes autorización sobre esta aula.' }
  }

  let nuevoEstado = !aula.codigo_activo
  if (esIdRemoto(aulaId)) {
    const guardado = await guardarFila(supabase.from('aulas').update({ codigo_activo: nuevoEstado }).eq('id', aulaId))
    if (!guardado.success) return guardado
    nuevoEstado = guardado.data.codigo_activo
  }

  aula.codigo_activo = nuevoEstado
  guardarEnStorage(STORAGE_AULAS, aulasLocales)

  return { 
    success: true, 
    codigo_activo: nuevoEstado,
    message: nuevoEstado ? 'Código activado. Los estudiantes pueden unirse.' : 'Código desactivado. Nuevos ingresos bloqueados.'
  }
}

/**
 * RF100: El profesor regenera el código del aula (el código anterior deja de servir inmediatamente)
 */
export async function regenerarCodigoAulaDocente({ aulaId, profesorId, esAdmin }) {
  const resultado = await obtenerAulaPorId(aulaId, { usuarioId: profesorId, esAdmin })
  if (!resultado.success) return resultado
  const aula = resultado.data
  if (!aula) return { success: false, error: 'Aula no encontrada.' }
  if (!esAdmin && aula.profesor_id !== profesorId) {
    return { success: false, error: 'No tienes autorización sobre esta aula.' }
  }

  let nuevoCodigo
  if (esIdRemoto(aulaId)) {
    try {
      const { data, error } = await supabase.rpc('regenerar_codigo_aula', { p_aula: aulaId })
      if (error) return falloPersistencia(error)
      if (typeof data !== 'string' || !data.trim()) {
        return { success: false, error: 'El servidor no devolvió el nuevo código. Recarga el aula antes de compartirlo.' }
      }
      nuevoCodigo = data
    } catch (error) { return falloPersistencia(error) }
  } else {
    do { nuevoCodigo = generarCodigoAula() } while (aulasLocales.some(a => a.codigo === nuevoCodigo))
  }

  aula.codigo = nuevoCodigo
  aula.codigo_activo = true
  guardarEnStorage(STORAGE_AULAS, aulasLocales)

  return { 
    success: true, 
    nuevoCodigo,
    message: `Código regenerado exitosamente: ${nuevoCodigo}. El código previo ha quedado invalidado.`
  }
}

/**
 * RF100: Enviar invitación con el código al correo del estudiante (@alu.unach.cl)
 */
export async function enviarInvitacionCorreo({ aulaId, correoEstudiante, profesorId, profesorNombre, esAdmin }) {
  const resultado = await obtenerAulaPorId(aulaId, { usuarioId: profesorId, esAdmin })
  if (!resultado.success) return resultado
  const aula = resultado.data
  if (!aula) return { success: false, error: 'Aula no encontrada.' }
  if (!esAdmin && aula.profesor_id !== profesorId) {
    return { success: false, error: 'No tienes permiso para gestionar invitaciones en esta aula.' }
  }

  if (!aula.codigo_activo) {
    return { success: false, error: 'El código de acceso de esta aula se encuentra desactivado. Actívalo antes de enviar invitaciones.' }
  }

  const validacion = validarCorreoInstitucional(correoEstudiante)
  if (!validacion.valido || validacion.rol !== 'usuario') {
    return { success: false, error: 'Debes ingresar un correo institucional de estudiante válido (@alu.unach.cl).' }
  }

  const correoLimpio = correoEstudiante.trim().toLowerCase()

  // Conectar con el servicio de correo real (Gmail)
  const resultadoEnvio = await enviarCorreoInvitacion({
    correo: correoLimpio,
    codigo: aula.codigo,
    aulaNombre: aula.nombre,
    profesorNombre: profesorNombre || 'Docente'
  })

  // Criterio de aceptación: Si el envío falla, NO dice "enviada" y registra el resultado del envío
  if (!resultadoEnvio.success) {
    const invitacionFallida = {
      id: `inv-err-${Date.now()}`,
      aula_id: aulaId,
      aula_nombre: aula.nombre,
      codigo_aula: aula.codigo,
      correo: correoLimpio,
      servicio: 'Gmail',
      estado: 'fallido',
      error_detalle: resultadoEnvio.error,
      intentado_en: new Date().toISOString()
    }
    invitacionesLocales.unshift(invitacionFallida)
    guardarEnStorage(STORAGE_INVITACIONES, invitacionesLocales)

    return {
      success: false,
      error: resultadoEnvio.error
    }
  }

  // Registro de envío exitoso
  const nuevaInvitacion = {
    id: `inv-${Date.now()}`,
    aula_id: aulaId,
    aula_nombre: aula.nombre,
    codigo_aula: aula.codigo,
    correo: correoLimpio,
    servicio: 'Gmail',
    estado: 'enviada',
    mensaje_id: resultadoEnvio.messageId || null,
    enviada_en: new Date().toISOString()
  }

  try {
    await supabase.from('invitaciones_aula').insert({
      aula_id: aulaId,
      correo: correoLimpio
    })
  } catch (_) {}

  invitacionesLocales.unshift(nuevaInvitacion)
  guardarEnStorage(STORAGE_INVITACIONES, invitacionesLocales)

  return {
    success: true,
    message: `Invitación enviada con éxito a ${correoLimpio} desde Gmail (Código: ${aula.codigo}).`,
    invitacion: nuevaInvitacion
  }
}

/**
 * RF100: Obtener el registro de invitaciones del aula (para verificar estados enviado/fallido)
 */
export async function obtenerInvitacionesAula(aulaId) {
  if (!aulaId) return { success: true, data: [] }
  if (!esIdRemoto(aulaId)) return { success: true, data: invitacionesLocales.filter(inv => inv.aula_id === aulaId) }
  try {
    const { data, error } = await supabase.from('invitaciones_aula').select('*').eq('aula_id', aulaId).order('enviada_en', { ascending: false })
    return error ? { ...falloPersistencia(error), data: [] } : { success: true, data: data || [] }
  } catch (error) { return { ...falloPersistencia(error), data: [] } }
}

// ==========================================
// RF101: GESTIÓN DE CURSOS DENTRO DEL AULA
// ==========================================

export async function obtenerCursosAula(aulaId) {
  if (esIdRemoto(aulaId)) try {
    const { data, error } = await supabase
      .from('cursos')
      .select('*, curso_estudiantes(usuario_id)')
      .eq('aula_id', aulaId)
      .order('creado_en', { ascending: true })

    if (error) return { ...falloPersistencia(error), data: [] }
    return {
      success: true,
      data: (data || []).map(c => ({
        ...c,
        cantidad_estudiantes: c.curso_estudiantes?.length || 0,
        estudiantes_ids: (c.curso_estudiantes || []).map(e => e.usuario_id)
      }))
    }
  } catch (error) { return { ...falloPersistencia(error), data: [] } }

  const cursos = cursosLocales.filter(c => c.aula_id === aulaId).map(c => {
    const asignados = cursoEstudiantesLocales.filter(ce => ce.curso_id === c.id)
    return {
      ...c,
      cantidad_estudiantes: asignados.length,
      estudiantes_ids: asignados.map(a => a.usuario_id)
    }
  })
  return { success: true, data: cursos }
}

export async function obtenerEstudiantesAula(aulaId) {
  if (esIdRemoto(aulaId)) try {
    const { data, error } = await supabase
      .from('aula_estudiantes')
      // Hay dos relaciones con perfiles: usuario_id (alumno) y retirado_por.
      .select('usuario_id, estado, perfiles:perfiles!aula_estudiantes_usuario_id_fkey(id, nombre, correo)')
      .eq('aula_id', aulaId)
      .eq('estado', 'activo')

    if (error) return { ...falloPersistencia(error), data: [] }
    return {
      success: true,
      data: (data || []).map(d => ({
        usuario_id: d.usuario_id,
        nombre: d.perfiles?.nombre || 'Estudiante',
        correo: d.perfiles?.correo || ''
      }))
    }
  } catch (error) { return { ...falloPersistencia(error), data: [] } }

  return { 
    success: true, 
    data: aulaEstudiantesLocales.filter(e => e.aula_id === aulaId && e.estado === 'activo') 
  }
}

export async function crearCurso({ aulaId, nombre, profesorId, esAdmin }) {
  if (!nombre || !nombre.trim()) return { success: false, error: 'El nombre del curso es obligatorio.' }

  const resultado = await obtenerAulaPorId(aulaId, { usuarioId: profesorId, esAdmin })
  if (!resultado.success) return resultado
  const aula = resultado.data
  if (aula && !esAdmin && aula.profesor_id !== profesorId) {
    return { success: false, error: 'No tienes autorización para gestionar cursos en esta aula.' }
  }

  const nombreLimpio = escaparHtml(sanitizarContenidoUsuario(nombre.trim(), 100))
  if (esIdRemoto(aulaId)) {
    return guardarFila(supabase.from('cursos').insert({ aula_id: aulaId, nombre: nombreLimpio }))
  }
  if (cursosLocales.some(c => c.aula_id === aulaId && c.nombre.toLowerCase() === nombreLimpio.toLowerCase())) {
    return { success: false, error: 'Ya existe un curso con este nombre dentro del aula.' }
  }

  const nuevoCurso = {
    id: `curso-${Date.now()}`,
    aula_id: aulaId,
    nombre: nombreLimpio,
    creado_en: new Date().toISOString(),
    cantidad_estudiantes: 0,
    estudiantes_ids: []
  }

  cursosLocales.push(nuevoCurso)
  guardarEnStorage(STORAGE_CURSOS, cursosLocales)
  return { success: true, data: nuevoCurso }
}

export async function renombrarCurso({ cursoId, nuevoNombre, aulaId, profesorId, esAdmin }) {
  if (!nuevoNombre || !nuevoNombre.trim()) return { success: false, error: 'El nombre no puede estar vacío.' }
  const resultado = await obtenerAulaPorId(aulaId, { usuarioId: profesorId, esAdmin })
  if (!resultado.success) return resultado
  const aula = resultado.data
  if (aula && !esAdmin && aula.profesor_id !== profesorId) {
    return { success: false, error: 'No tienes permiso para modificar este curso.' }
  }

  const nombreLimpio = escaparHtml(sanitizarContenidoUsuario(nuevoNombre.trim(), 100))
  if (esIdRemoto(aulaId)) {
    return guardarFila(supabase.from('cursos').update({ nombre: nombreLimpio }).eq('id', cursoId).eq('aula_id', aulaId))
  }

  const curso = cursosLocales.find(c => c.id === cursoId && c.aula_id === aulaId)
  if (!curso) return { success: false, error: 'Curso no encontrado en esta aula.' }
  if (curso) {
    curso.nombre = nombreLimpio
    guardarEnStorage(STORAGE_CURSOS, cursosLocales)
  }
  return { success: true }
}

export async function eliminarCurso({ cursoId, aulaId, profesorId, esAdmin }) {
  const resultado = await obtenerAulaPorId(aulaId, { usuarioId: profesorId, esAdmin })
  if (!resultado.success) return resultado
  const aula = resultado.data
  if (!esAdmin && aula.profesor_id !== profesorId) {
    return { success: false, error: 'No tienes permiso para eliminar este curso.' }
  }

  if (esIdRemoto(aulaId)) {
    const eliminado = await guardarFila(supabase.from('cursos').delete().eq('id', cursoId).eq('aula_id', aulaId))
    if (!eliminado.success) return eliminado
  } else if (!cursosLocales.some(c => c.id === cursoId && c.aula_id === aulaId)) {
    return { success: false, error: 'Curso no encontrado en esta aula.' }
  }

  cursoEstudiantesLocales = cursoEstudiantesLocales.filter(ce => ce.curso_id !== cursoId)
  cursosLocales = cursosLocales.filter(c => c.id !== cursoId)

  guardarEnStorage(STORAGE_CURSO_ESTUDIANTES, cursoEstudiantesLocales)
  guardarEnStorage(STORAGE_CURSOS, cursosLocales)
  return { success: true }
}

export async function actualizarEstudiantesCurso({ cursoId, aulaId, estudiantesIds }) {
  if (!Array.isArray(estudiantesIds)) return { success: false, error: 'La lista de estudiantes no es válida.' }
  estudiantesIds = [...new Set(estudiantesIds)]
  if (esIdRemoto(aulaId)) {
    try {
      const curso = await supabase.from('cursos').select('id').eq('id', cursoId).eq('aula_id', aulaId).maybeSingle()
      if (curso.error) return falloPersistencia(curso.error)
      if (!curso.data) return { success: false, error: 'Curso no encontrado en esta aula.' }
      const actuales = await supabase.from('curso_estudiantes').select('usuario_id').eq('curso_id', cursoId).eq('aula_id', aulaId)
      if (actuales.error) return falloPersistencia(actuales.error)
      const idsActuales = (actuales.data || []).map(e => e.usuario_id)
      const agregar = estudiantesIds.filter(id => !idsActuales.includes(id))
      const quitar = idsActuales.filter(id => !estudiantesIds.includes(id))
      // No borrar las asignaciones existentes si falla el ingreso de las nuevas.
      if (agregar.length) {
        const { error } = await supabase.from('curso_estudiantes').insert(agregar.map(usuario_id => ({ curso_id: cursoId, aula_id: aulaId, usuario_id })))
        if (error) return falloPersistencia(error)
      }
      if (quitar.length) {
        const { error } = await supabase.from('curso_estudiantes').delete().eq('curso_id', cursoId).eq('aula_id', aulaId).in('usuario_id', quitar)
        if (error) return { success: false, error: 'No se completó la asignación. Recarga el curso para revisar los cambios guardados. ' + error.message }
      }
      const verificacion = await supabase.from('curso_estudiantes').select('usuario_id').eq('curso_id', cursoId).eq('aula_id', aulaId)
      if (verificacion.error) return falloPersistencia(verificacion.error)
      const guardados = (verificacion.data || []).map(e => e.usuario_id)
      if (guardados.length !== estudiantesIds.length || estudiantesIds.some(id => !guardados.includes(id))) {
        return { success: false, error: 'No se guardaron todas las asignaciones. Recarga el curso y revisa tus permisos.' }
      }
      return { success: true }
    } catch (error) { return falloPersistencia(error) }
  }
  if (!cursosLocales.some(c => c.id === cursoId && c.aula_id === aulaId)) {
    return { success: false, error: 'Curso no encontrado en esta aula.' }
  }

  cursoEstudiantesLocales = cursoEstudiantesLocales.filter(ce => ce.curso_id !== cursoId)
  estudiantesIds.forEach(uid => {
    cursoEstudiantesLocales.push({ curso_id: cursoId, aula_id: aulaId, usuario_id: uid })
  })

  guardarEnStorage(STORAGE_CURSO_ESTUDIANTES, cursoEstudiantesLocales)
  return { success: true }
}

/**
 * RF102: Retirar a uno o varios estudiantes del aula
 */
export async function retirarEstudiantesAula({ aulaId, estudiantesIds, profesorId, esAdmin }) {
  if (!aulaId) return { success: false, error: 'ID de aula no proporcionado.' }
  if (!estudiantesIds || estudiantesIds.length === 0) {
    return { success: false, error: 'No se seleccionaron estudiantes para retirar.' }
  }

  const resultado = await obtenerAulaPorId(aulaId, { usuarioId: profesorId, esAdmin })
  if (!resultado.success) return resultado
  if (esIdRemoto(aulaId)) try {
    const { data, error } = await supabase.rpc('retirar_estudiantes', {
      p_aula: aulaId,
      p_usuarios: estudiantesIds
    })
    if (error) return falloPersistencia(error)
    if (!Number.isInteger(data) || data < 0) return { success: false, error: 'El servidor no confirmó el retiro de estudiantes.' }
    return { success: true, count: data, message: `Se retiró a ${data} estudiante(s) del aula.` }
  } catch (error) { return falloPersistencia(error) }

  // 2. Actualizar almacenamiento local para pruebas inmediatas y modo offline
  aulaEstudiantesLocales = aulaEstudiantesLocales.map(e => {
    if (e.aula_id === aulaId && estudiantesIds.includes(e.usuario_id)) {
      return {
        ...e,
        estado: 'retirado',
        retirado_en: new Date().toISOString(),
        retirado_por: profesorId
      }
    }
    return e
  })
  guardarEnStorage(STORAGE_AULA_ESTUDIANTES, aulaEstudiantesLocales)

  // Desvincular de los cursos de esa aula
  cursoEstudiantesLocales = cursoEstudiantesLocales.filter(
    ce => !(ce.aula_id === aulaId && estudiantesIds.includes(ce.usuario_id))
  )
  guardarEnStorage(STORAGE_CURSO_ESTUDIANTES, cursoEstudiantesLocales)

  // 3. Registrar en auditoría
  try {
    const STORAGE_AUDITORIA = 'sensor_pulso_auditoria_roles'
    const logs = JSON.parse(localStorage.getItem(STORAGE_AUDITORIA) || '[]')
    logs.unshift({
      id: `audit-${Date.now()}`,
      accion: 'retiro_estudiantes',
      tabla: 'aulas',
      registro_id: aulaId,
      actor_id: profesorId,
      detalles: {
        usuarios_retirados: estudiantesIds,
        cantidad: estudiantesIds.length
      },
      creado_en: new Date().toISOString()
    })
    localStorage.setItem(STORAGE_AUDITORIA, JSON.stringify(logs))
  } catch (_) {}

  return {
    success: true,
    count: estudiantesIds.length,
    message: `Se retiró exitosamente a ${estudiantesIds.length} estudiante(s) del aula.`
  }
}

/**
 * RF117: Visibilidad del profesor sobre evaluaciones asignadas.
 * Ve de cada estudiante de su aula SOLO:
 * - Nombre del estudiante
 * - Calificacion (puntaje y porcentaje)
 * - Nivel de logro (logrado, medianamente_logrado, no_logrado)
 * - Respuestas de la evaluacion asignada
 * - Mediciones asignadas a la evaluacion (BPM, SpO2, senal PPG)
 *
 * RESTRICCIONES DE SEGURIDAD (RF116/RF117):
 * - NUNCA incluye datos personales o de salud declarados (estres, sueno, cafeina, medicacion).
 * - Si un estudiante fue retirado del aula (RF102), el profesor pierde de inmediato el acceso.
 */
export async function obtenerIntentosEvaluacionAula(aulaId, evaluacionId) {
  if (!aulaId || !evaluacionId) return { success: true, data: [] }

  // 1. Obtener los estudiantes actualmente activos en el aula (RF102/RF117)
  const resEstudiantes = await obtenerEstudiantesAula(aulaId)
  if (!resEstudiantes.success) return resEstudiantes
  const estudiantesActivos = resEstudiantes.data || []
  const idsActivos = new Set(estudiantesActivos.map(e => e.usuario_id))

  // 2. Intentar consultar en Supabase
  try {
    const { data, error } = await supabase
      .from('intentos_evaluacion')
      .select(`
        id,
        evaluacion_id,
        usuario_id,
        puntaje,
        puntaje_maximo,
        porcentaje,
        nivel,
        inicio,
        fin,
        perfiles:usuario_id(id, nombre, correo),
        mediciones:medicion_id(id, bpm:bpm_promedio, spo2:spo2_promedio, creado_en, dentro_de_rango),
        respuestas(id, pregunta_id, respuesta, es_correcta, puntaje, preguntas(texto:enunciado))
      `)
      .eq('evaluacion_id', evaluacionId)

    if (error) {
      return { success: false, error: error.message, data: [] }
    }

    if (data) {
      // Filtrar estrictamente solo estudiantes que sigan activos en el aula (RF102/RF117)
      const filtrados = data
        .filter(intento => idsActivos.has(intento.usuario_id))
        .map(intento => ({
          id: intento.id,
          evaluacion_id: intento.evaluacion_id,
          usuario_id: intento.usuario_id,
          estudiante_nombre: intento.perfiles?.nombre || 'Estudiante',
          estudiante_correo: intento.perfiles?.correo || '',
          puntaje: Number(intento.puntaje) || 0,
          puntaje_maximo: Number(intento.puntaje_maximo) || 100,
          porcentaje: Number(intento.porcentaje) || 0,
          nivel: intento.nivel || 'no_logrado',
          inicio: intento.inicio,
          fin: intento.fin,
          respuestas: (intento.respuestas || []).map(r => ({
            pregunta_id: r.pregunta_id,
            pregunta: r.preguntas?.texto || 'Pregunta de evaluacion',
            respuesta: typeof r.respuesta === 'object' ? JSON.stringify(r.respuesta) : String(r.respuesta),
            es_correcta: Boolean(r.es_correcta),
            puntaje: Number(r.puntaje) || 0
          })),
          medicion: intento.mediciones ? {
            id: intento.mediciones.id,
            bpm: intento.mediciones.bpm,
            spo2: intento.mediciones.spo2,
            dentroDeRango: intento.mediciones.dentro_de_rango,
            fecha: intento.mediciones.creado_en
          } : null
        }))

      return { success: true, data: filtrados }
    }
  } catch (error) {
    return { success: false, error: error.message || 'No se pudieron cargar los intentos.', data: [] }
  }

  return { success: true, data: [] }
}

/**
 * RF117: Estadisticas agregadas del aula sobre datos no cifrados, sin identificar a la persona.
 */
export async function obtenerEstadisticasEvaluacionAula(aulaId, evaluacionId) {
  const resIntentos = await obtenerIntentosEvaluacionAula(aulaId, evaluacionId)
    if (!resIntentos.success) return resIntentos
  const intentos = resIntentos.data || []

  const resEst = await obtenerEstudiantesAula(aulaId)
  if (!resEst.success) return resEst
  const totalEstudiantes = (resEst.data || []).length
  const totalEvaluados = intentos.length

  if (totalEvaluados === 0) {
    return {
      success: true,
      data: {
        totalEstudiantes,
        totalEvaluados: 0,
        promedioCalificacion: 0,
        tasaAprobacion: 0,
        distribucionNiveles: {
          logrado: 0,
          medianamente_logrado: 0,
          no_logrado: 0
        },
        promedioBpm: null,
        promedioSpo2: null
      }
    }
  }

  const sumaNotas = intentos.reduce((acc, i) => acc + (i.porcentaje || 0), 0)
  const promedioCalificacion = parseFloat((sumaNotas / totalEvaluados).toFixed(1))

  const niveles = {
    logrado: intentos.filter(i => i.nivel === 'logrado').length,
    medianamente_logrado: intentos.filter(i => i.nivel === 'medianamente_logrado').length,
    no_logrado: intentos.filter(i => i.nivel === 'no_logrado').length
  }

  const tasaAprobacion = parseFloat(
    (((niveles.logrado + niveles.medianamente_logrado) / totalEvaluados) * 100).toFixed(1)
  )

  const medicionesConBpm = intentos.filter(i => i.medicion && i.medicion.bpm > 0)
  const sumaBpm = medicionesConBpm.reduce((acc, i) => acc + i.medicion.bpm, 0)
  const promedioBpm = medicionesConBpm.length > 0
    ? parseFloat((sumaBpm / medicionesConBpm.length).toFixed(1))
    : null

  const medicionesConSpo2 = intentos.filter(i => i.medicion && i.medicion.spo2 > 0)
  const sumaSpo2 = medicionesConSpo2.reduce((acc, i) => acc + i.medicion.spo2, 0)
  const promedioSpo2 = medicionesConSpo2.length > 0
    ? parseFloat((sumaSpo2 / medicionesConSpo2.length).toFixed(1))
    : null

  return {
    success: true,
    data: {
      totalEstudiantes,
      totalEvaluados,
      promedioCalificacion,
      tasaAprobacion,
      distribucionNiveles: niveles,
      promedioBpm,
      promedioSpo2
    }
  }
}

// ==========================================
// RF100 / RF102: INVITAR VARIOS A LA VEZ Y ELIMINAR EL AULA
// ==========================================

/**
 * RF100: invita a varios estudiantes en UNA sola petición: el servidor los manda todos a la vez desde Gmail.
 * Valida el aula, el permiso y el código una vez; después registra el resultado de cada correo.
 * Un correo rechazado no impide que salgan los demás; el resultado dice cuáles fallaron y por qué.
 */
export async function enviarInvitacionesVarias({
  aulaId, correos, profesorId, profesorNombre, esAdmin, alProgresar = null
}) {
  const lista = [...new Set((correos || []).map((c) => String(c || '').trim().toLowerCase()).filter(Boolean))]
  const sinEnvio = (error) => ({ success: false, error, enviados: [], fallidos: lista.map((correo) => ({ correo, error })) })

  if (!lista.length) return { success: false, error: 'Agrega al menos un correo.', enviados: [], fallidos: [] }
  if (lista.length > MAX_INVITACIONES_POR_ENVIO) {
    return { success: false, error: `Puedes invitar hasta ${MAX_INVITACIONES_POR_ENVIO} estudiantes por envío.`, enviados: [], fallidos: [] }
  }

  const resultado = await obtenerAulaPorId(aulaId, { usuarioId: profesorId, esAdmin })
  if (!resultado.success) return sinEnvio(resultado.error)
  const aula = resultado.data
  if (!esAdmin && aula.profesor_id !== profesorId) {
    return sinEnvio('No tienes permiso para gestionar invitaciones en esta aula.')
  }
  if (!aula.codigo_activo) {
    return sinEnvio('El código de acceso de esta aula se encuentra desactivado. Actívalo antes de enviar invitaciones.')
  }
  const noValidos = lista.filter((c) => {
    const v = validarCorreoInstitucional(c)
    return !v.valido || v.rol !== 'usuario'
  })
  if (noValidos.length) {
    return sinEnvio(`Estos correos no son de estudiante institucional (@alu.unach.cl): ${noValidos.join(', ')}.`)
  }

  if (typeof alProgresar === 'function') alProgresar({ hecho: 0, total: lista.length })
  const envio = await enviarCorreosInvitacion({
    correos: lista,
    codigo: aula.codigo,
    aulaNombre: aula.nombre,
    profesorNombre: profesorNombre || 'Docente'
  })
  if (typeof alProgresar === 'function') alProgresar({ hecho: lista.length, total: lista.length })

  const enviados = (envio.enviados || []).map((e) => (typeof e === 'string' ? { correo: e, id: null } : e))
  const fallidos = envio.fallidos || []
  const ahora = new Date().toISOString()

  // Registro de cada correo (enviado o fallido) para el historial del aula
  const registros = [
    ...enviados.map((e, i) => ({
      id: `inv-${Date.now()}-${i}`, aula_id: aulaId, aula_nombre: aula.nombre, codigo_aula: aula.codigo,
      correo: e.correo, servicio: 'Gmail', estado: 'enviada', mensaje_id: e.id || null, enviada_en: ahora
    })),
    ...fallidos.map((f, i) => ({
      id: `inv-err-${Date.now()}-${i}`, aula_id: aulaId, aula_nombre: aula.nombre, codigo_aula: aula.codigo,
      correo: f.correo, servicio: 'Gmail', estado: 'fallido', error_detalle: f.error, intentado_en: ahora
    }))
  ]
  invitacionesLocales.unshift(...registros)
  guardarEnStorage(STORAGE_INVITACIONES, invitacionesLocales)
  if (enviados.length) {
    try {
      await supabase.from('invitaciones_aula').insert(enviados.map((e) => ({ aula_id: aulaId, correo: e.correo })))
    } catch (_) {}
  }

  if (!envio.success) {
    return { success: false, enviados: [], fallidos, error: envio.error || fallidos[0]?.error || 'No se pudo enviar ninguna invitación.' }
  }
  return {
    success: true,
    enviados: enviados.map((e) => e.correo),
    fallidos,
    message: `Se enviaron ${enviados.length} invitación(es) a la vez${fallidos.length ? ` y ${fallidos.length} fallaron` : ''}.`
  }
}

/**
 * RF102: elimina un aula completa con sus cursos, estudiantes, invitaciones y evaluaciones.
 * No se puede deshacer: la pantalla pide escribir el nombre del aula antes de llamar a esta función.
 * Solo el profesor dueño o un administrador (en Supabase lo exige además la política RLS aulas_borrar).
 */
export async function eliminarAula({ aulaId, profesorId, esAdmin }) {
  if (!aulaId) return { success: false, error: 'ID de aula no proporcionado.' }

  const local = aulasLocales.find((a) => a.id === aulaId)
  if (local && !esAdmin && local.profesor_id !== profesorId) {
    return { success: false, error: 'Solo el profesor dueño del aula o un administrador puede eliminarla.' }
  }

  // 1. Supabase: el borrado en cascada elimina cursos, estudiantes, invitaciones y evaluaciones del aula
  let borradoRemoto = false
  let falloRemoto = null
  try {
    const { data, error } = await supabase.from('aulas').delete().eq('id', aulaId).select('id')
    if (error) falloRemoto = error
    else borradoRemoto = Array.isArray(data) && data.length > 0
  } catch (err) {
    falloRemoto = err
  }

  // Un aula de la base (id uuid) que la base no borró sigue existiendo: no se puede decir que se eliminó.
  // Un aula solo local (id de prueba) o inexistente en este navegador y en la base tampoco se da por eliminada.
  const esDeLaBase = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(aulaId)
  if ((esDeLaBase && !borradoRemoto) || (!local && !borradoRemoto)) {
    return {
      success: false,
      error: falloRemoto?.message
        ? `No se pudo eliminar el aula: ${falloRemoto.message}`
        : 'No se pudo eliminar el aula (no existe o no tienes permiso).'
    }
  }

  // 2. Copia local: aula y todo lo que colgaba de ella
  const evaluacionesDelAula = evaluacionesLocales.filter((e) => e.aula_id === aulaId).map((e) => e.id)
  aulasLocales = aulasLocales.filter((a) => a.id !== aulaId)
  aulaEstudiantesLocales = aulaEstudiantesLocales.filter((e) => e.aula_id !== aulaId)
  cursosLocales = cursosLocales.filter((c) => c.aula_id !== aulaId)
  cursoEstudiantesLocales = cursoEstudiantesLocales.filter((c) => c.aula_id !== aulaId)
  invitacionesLocales = invitacionesLocales.filter((i) => i.aula_id !== aulaId)
  evaluacionesLocales = evaluacionesLocales.filter((e) => e.aula_id !== aulaId)
  intentosEvaluacionesLocales = intentosEvaluacionesLocales.filter(
    (i) => i.aula_id !== aulaId && !evaluacionesDelAula.includes(i.evaluacion_id)
  )
  guardarEnStorage(STORAGE_AULAS, aulasLocales)
  guardarEnStorage(STORAGE_AULA_ESTUDIANTES, aulaEstudiantesLocales)
  guardarEnStorage(STORAGE_CURSOS, cursosLocales)
  guardarEnStorage(STORAGE_CURSO_ESTUDIANTES, cursoEstudiantesLocales)
  guardarEnStorage(STORAGE_INVITACIONES, invitacionesLocales)
  guardarEnStorage(STORAGE_EVALUACIONES, evaluacionesLocales)
  guardarEnStorage(STORAGE_INTENTOS_EVALUACIONES, intentosEvaluacionesLocales)

  // 3. Auditoría en el servidor (RF62): el actor y la hora los pone la base
  registrarEventoAuditoria({
    accion: 'eliminacion_aula',
    entidad: 'aulas',
    entidadId: aulaId,
    entidadNombre: local?.nombre || null,
    detalle: { evaluaciones: evaluacionesDelAula.length }
  }).catch(() => {})

  return { success: true, message: 'Aula eliminada.' }
}
