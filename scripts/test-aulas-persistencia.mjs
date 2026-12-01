// Regresiones del panel docente. Todas las consultas están simuladas; no usa la BD real.
import assert from 'node:assert/strict'

globalThis.fetch = async () => { throw new Error('Red desactivada en pruebas') }
const { supabase } = await import('../src/services/supabase.js')
const servicio = await import('../src/services/aulasService.js')

const aulaId = '11111111-1111-1111-1111-111111111111'
const profesorId = '22222222-2222-2222-2222-222222222222'
const cursoId = '33333333-3333-3333-3333-333333333333'
const estudianteId = '44444444-4444-4444-4444-444444444444'
const aula = { id: aulaId, profesor_id: profesorId, nombre: 'Aula remota', codigo: 'ANTERIOR', codigo_activo: true }
const contexto = { aulaId, profesorId, esAdmin: false }
let pendientes = []
let llamadas = []
let pruebas = 0

function responder(tipo, nombre, respuesta, comprobar) {
  pendientes.push({ tipo, nombre, respuesta, comprobar })
}
function ejecutar(consulta) {
  llamadas.push(consulta)
  const esperado = pendientes.shift()
  assert.ok(esperado, `Consulta inesperada: ${JSON.stringify(consulta)}`)
  assert.equal(consulta.tipo, esperado.tipo)
  assert.equal(consulta.nombre, esperado.nombre)
  esperado.comprobar?.(consulta)
  if (esperado.respuesta instanceof Error) throw esperado.respuesta
  return esperado.respuesta
}
supabase.from = (nombre) => {
  const consulta = { tipo: 'tabla', nombre, pasos: [] }
  const cadena = {}
  for (const paso of ['select', 'insert', 'update', 'delete', 'eq', 'in', 'order', 'maybeSingle']) {
    cadena[paso] = (...args) => { consulta.pasos.push([paso, ...args]); return cadena }
  }
  cadena.then = (resolve, reject) => Promise.resolve().then(() => ejecutar(consulta)).then(resolve, reject)
  return cadena
}
supabase.rpc = async (nombre, args) => ejecutar({ tipo: 'rpc', nombre, args })
const leerAula = (datos = aula) => responder('tabla', 'aulas', { data: { ...datos }, error: null })
const fallo = { data: null, error: { message: 'Permiso denegado por el servidor' } }
const tienePaso = (consulta, paso) => consulta.pasos.some(p => JSON.stringify(p) === JSON.stringify(paso))
async function probar(nombre, fn) {
  pendientes = []
  llamadas = []
  await fn()
  assert.equal(pendientes.length, 0, 'Faltó ejecutar una consulta esperada')
  pruebas++
  console.log(`OK ${nombre}`)
}

await probar('Regenerar usa el código exacto del RPC sin tener aula en localStorage', async () => {
  leerAula()
  responder('rpc', 'regenerar_codigo_aula', { data: 'NUEVO123', error: null }, q => assert.deepEqual(q.args, { p_aula: aulaId }))
  const res = await servicio.regenerarCodigoAulaDocente(contexto)
  assert.equal(res.success, true)
  assert.equal(res.nuevoCodigo, 'NUEVO123')
})
await probar('Regenerar no inventa un código si falla el RPC', async () => {
  leerAula()
  responder('rpc', 'regenerar_codigo_aula', fallo)
  const res = await servicio.regenerarCodigoAulaDocente(contexto)
  assert.equal(res.success, false)
  assert.equal(res.error, fallo.error.message)
  assert.equal(res.nuevoCodigo, undefined)
})
await probar('Regenerar rechaza una respuesta sin código', async () => {
  leerAula()
  responder('rpc', 'regenerar_codigo_aula', { data: null, error: null })
  assert.equal((await servicio.regenerarCodigoAulaDocente(contexto)).success, false)
})
await probar('Desactivar obtiene el estado del aula remota y confirma el cambio', async () => {
  leerAula()
  responder('tabla', 'aulas', { data: { ...aula, codigo_activo: false }, error: null }, q => {
    assert.ok(tienePaso(q, ['update', { codigo_activo: false }]))
    assert.ok(tienePaso(q, ['eq', 'id', aulaId]))
  })
  const res = await servicio.alternarEstadoCodigoAula(contexto)
  assert.equal(res.success, true)
  assert.equal(res.codigo_activo, false)
})
await probar('Una actualización sin filas afectadas no se anuncia como éxito', async () => {
  leerAula()
  responder('tabla', 'aulas', { data: null, error: null })
  assert.equal((await servicio.alternarEstadoCodigoAula(contexto)).success, false)
})
await probar('Otro profesor no puede regenerar ni actualizar el aula', async () => {
  leerAula()
  assert.equal((await servicio.regenerarCodigoAulaDocente({ ...contexto, profesorId: estudianteId })).success, false)
  assert.equal(llamadas.length, 1)
})
await probar('Eliminar curso de aula remota sí consulta la BD y limita el aula', async () => {
  leerAula()
  responder('tabla', 'cursos', { data: { id: cursoId }, error: null }, q => {
    assert.ok(tienePaso(q, ['delete']))
    assert.ok(tienePaso(q, ['eq', 'id', cursoId]))
    assert.ok(tienePaso(q, ['eq', 'aula_id', aulaId]))
  })
  assert.equal((await servicio.eliminarCurso({ ...contexto, cursoId })).success, true)
})
for (const respuesta of [fallo, { data: null, error: null }, new Error('Sin conexión')]) {
  await probar(`Eliminar propaga fallo/ausencia: ${respuesta.error?.message || respuesta.message || 'sin filas'}`, async () => {
    leerAula()
    responder('tabla', 'cursos', respuesta)
    assert.equal((await servicio.eliminarCurso({ ...contexto, cursoId })).success, false)
  })
}
await probar('Crear aula fallida no agrega un aula local ficticia', async () => {
  responder('tabla', 'aulas', fallo)
  const res = await servicio.crearAula({ nombre: 'Prueba', profesorId, tienePermiso: true })
  assert.equal(res.success, false)
  responder('tabla', 'aulas', { data: [], error: null })
  assert.deepEqual((await servicio.obtenerAulas({ usuarioId: profesorId, esProfesor: true })).data, [])
})
await probar('Crear aula devuelve la fila guardada por el servidor', async () => {
  responder('tabla', 'aulas', { data: aula, error: null })
  assert.deepEqual((await servicio.crearAula({ nombre: 'Prueba', profesorId, tienePermiso: true })).data, aula)
})
await probar('Crear y renombrar curso propagan errores de persistencia', async () => {
  leerAula()
  responder('tabla', 'cursos', fallo)
  assert.equal((await servicio.crearCurso({ ...contexto, nombre: 'Sección' })).success, false)
  leerAula()
  responder('tabla', 'cursos', fallo)
  assert.equal((await servicio.renombrarCurso({ ...contexto, cursoId, nuevoNombre: 'Sección' })).success, false)
})
await probar('Un administrador gestiona cursos de otro profesor usando la BD', async () => {
  const admin = { ...contexto, profesorId: estudianteId, esAdmin: true, cursoId }
  for (const accion of [
    () => servicio.crearCurso({ ...admin, nombre: 'Curso de prueba admin' }),
    () => servicio.renombrarCurso({ ...admin, nuevoNombre: 'Curso renombrado' }),
    () => servicio.eliminarCurso(admin)
  ]) {
    leerAula()
    responder('tabla', 'cursos', { data: { id: cursoId, aula_id: aulaId }, error: null })
    assert.equal((await accion()).success, true)
  }
})
await probar('Lecturas fallidas no se reemplazan por datos locales', async () => {
  responder('tabla', 'aulas', fallo)
  assert.equal((await servicio.obtenerAulas({ usuarioId: profesorId, esProfesor: true })).success, false)
  responder('tabla', 'aulas', fallo)
  assert.equal((await servicio.obtenerAulaPorId(aulaId)).success, false)
  responder('tabla', 'cursos', fallo)
  assert.equal((await servicio.obtenerCursosAula(aulaId)).success, false)
  responder('tabla', 'aula_estudiantes', fallo)
  assert.equal((await servicio.obtenerEstudiantesAula(aulaId)).success, false)
})
await probar('La lista usa el perfil del alumno, sin ambigüedad con quien lo retiró', async () => {
  responder('tabla', 'aula_estudiantes', {
    data: [{ usuario_id: estudianteId, estado: 'activo', perfiles: { id: estudianteId, nombre: 'Alumno de prueba', correo: 'alumno@alu.unach.cl' } }],
    error: null
  }, q => {
    assert.ok(tienePaso(q, ['select', 'usuario_id, estado, perfiles:perfiles!aula_estudiantes_usuario_id_fkey(id, nombre, correo)']))
    assert.ok(tienePaso(q, ['eq', 'aula_id', aulaId]))
    assert.ok(tienePaso(q, ['eq', 'estado', 'activo']))
  })
  const res = await servicio.obtenerEstudiantesAula(aulaId)
  assert.equal(res.success, true)
  assert.deepEqual(res.data, [{ usuario_id: estudianteId, nombre: 'Alumno de prueba', correo: 'alumno@alu.unach.cl' }])
})
await probar('Una relación ambigua se comunica como error, no como aula sin inscritos', async () => {
  responder('tabla', 'aula_estudiantes', { data: null, error: { code: 'PGRST201', message: 'Más de una relación con perfiles' } })
  const res = await servicio.obtenerEstudiantesAula(aulaId)
  assert.equal(res.success, false)
  assert.match(res.error, /relación/)
})
await probar('Retirar estudiantes respeta el error y la cantidad real del RPC', async () => {
  leerAula()
  responder('rpc', 'retirar_estudiantes', fallo)
  assert.equal((await servicio.retirarEstudiantesAula({ ...contexto, estudiantesIds: [estudianteId] })).success, false)
  leerAula()
  responder('rpc', 'retirar_estudiantes', { data: 0, error: null })
  assert.equal((await servicio.retirarEstudiantesAula({ ...contexto, estudiantesIds: [estudianteId] })).count, 0)
})
await probar('Asignación fallida conserva las inscripciones anteriores', async () => {
  responder('tabla', 'cursos', { data: { id: cursoId }, error: null })
  responder('tabla', 'curso_estudiantes', { data: [{ usuario_id: 'anterior' }], error: null })
  responder('tabla', 'curso_estudiantes', fallo)
  assert.equal((await servicio.actualizarEstudiantesCurso({ aulaId, cursoId, estudiantesIds: [estudianteId] })).success, false)
  assert.ok(llamadas.every(q => !q.pasos?.some(p => p[0] === 'delete')))
})
await probar('Asignación confirma las altas y bajas realmente guardadas', async () => {
  responder('tabla', 'cursos', { data: { id: cursoId }, error: null })
  responder('tabla', 'curso_estudiantes', { data: [{ usuario_id: 'anterior' }], error: null })
  responder('tabla', 'curso_estudiantes', { data: null, error: null }, q => assert.ok(q.pasos.some(p => p[0] === 'insert')))
  responder('tabla', 'curso_estudiantes', { data: null, error: null }, q => {
    assert.ok(tienePaso(q, ['delete']))
    assert.ok(tienePaso(q, ['in', 'usuario_id', ['anterior']]))
  })
  responder('tabla', 'curso_estudiantes', { data: [{ usuario_id: estudianteId }], error: null })
  assert.equal((await servicio.actualizarEstudiantesCurso({ aulaId, cursoId, estudiantesIds: [estudianteId] })).success, true)
})
await probar('Una baja bloqueada silenciosamente no produce éxito', async () => {
  responder('tabla', 'cursos', { data: { id: cursoId }, error: null })
  responder('tabla', 'curso_estudiantes', { data: [{ usuario_id: estudianteId }], error: null })
  responder('tabla', 'curso_estudiantes', { data: null, error: null })
  responder('tabla', 'curso_estudiantes', { data: [{ usuario_id: estudianteId }], error: null })
  assert.equal((await servicio.actualizarEstudiantesCurso({ aulaId, cursoId, estudiantesIds: [] })).success, false)
})
await probar('Un fallo tras agregar estudiantes se comunica como cambio incompleto', async () => {
  responder('tabla', 'cursos', { data: { id: cursoId }, error: null })
  responder('tabla', 'curso_estudiantes', { data: [{ usuario_id: 'anterior' }], error: null })
  responder('tabla', 'curso_estudiantes', { data: null, error: null })
  responder('tabla', 'curso_estudiantes', fallo)
  const res = await servicio.actualizarEstudiantesCurso({ aulaId, cursoId, estudiantesIds: [estudianteId] })
  assert.equal(res.success, false)
  assert.match(res.error, /Recarga el curso/)
})
await probar('Una cuenta real no se inscribe solo en un ejemplo local', async () => {
  responder('rpc', 'unirse_a_aula', fallo)
  assert.equal((await servicio.unirseAulaPorCodigo({ codigo: 'K8M3X9P2', usuarioId: estudianteId })).success, false)
})
await probar('Unirse con código inválido conserva el error del servidor', async () => {
  responder('rpc', 'unirse_a_aula', fallo)
  assert.equal((await servicio.unirseAulaPorCodigo({ codigo: 'NUEVO123', usuarioId: estudianteId })).success, false)
})
await probar('Invitaciones verifican el estado actual antes de enviar correo', async () => {
  leerAula({ ...aula, codigo_activo: false })
  const res = await servicio.enviarInvitacionesVarias({ ...contexto, correos: ['alumno@alu.unach.cl'] })
  assert.equal(res.success, false)
  assert.equal(res.fallidos.length, 1)
  assert.match(res.error, /desactivado/)
})
console.log(`\n${pruebas} pruebas de persistencia aprobadas. Sin acceso a datos reales.`)
