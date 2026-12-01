// Consultas simuladas: no modifica datos ni necesita credenciales reales.
import assert from 'node:assert/strict'
globalThis.fetch = async () => { throw new Error('Red desactivada en pruebas') }
const { supabase } = await import('../src/services/supabase.js')
const admin = await import('../src/services/adminService.js')
const evals = await import('../src/services/evaluacionesService.js')
const banco = await import('../src/services/bancoPreguntasService.js')
const id = '11111111-1111-1111-1111-111111111111'
let pendientes = [], consultas = [], total = 0
supabase.auth.getSession = async () => ({ data: { session: null } })
function ejecutar(tabla, pasos) {
  consultas.push({ tabla, pasos })
  assert.ok(pendientes.length, `Consulta inesperada: ${tabla}`)
  const [esperada, resultado] = pendientes.shift()
  assert.equal(tabla, esperada)
  if (resultado instanceof Error) throw resultado
  return resultado
}
supabase.from = tabla => {
  const pasos = [], q = {}
  for (const paso of ['select', 'update', 'insert', 'upsert', 'delete', 'eq', 'is', 'order', 'single', 'maybeSingle']) {
    q[paso] = (...args) => { pasos.push([paso, ...args]); return q }
  }
  q.then = (ok, mal) => Promise.resolve().then(() => ejecutar(tabla, pasos)).then(ok, mal)
  return q
}
supabase.rpc = async nombre => ejecutar(nombre, [])
const fallo = { data: null, error: { message: 'Permiso denegado' } }
const vacio = { data: null, error: null }
const fila = { data: { id, rol: 'usuario', es_admin: false }, error: null }
async function prueba(nombre, respuestas, fn) {
  pendientes = [...respuestas]; consultas = []
  await fn()
  assert.equal(pendientes.length, 0)
  console.log('OK', nombre); total++
}
const cambio = { id, nuevoRol: 'profesor', nuevoEsAdmin: false, actorEsAdmin: true, actorId: id }
await prueba('No se muestran cuentas de ejemplo cuando falla la lectura', [['perfiles', fallo]], async () => {
  assert.equal((await admin.obtenerCuentas()).success, false)
})
await prueba('Una lista vacía de usuarios permanece vacía', [['perfiles', { data: [], error: null }]], async () => {
  assert.deepEqual((await admin.obtenerCuentas()).data, [])
})
for (const respuesta of [fallo, vacio, new Error('Sin conexión')]) {
  await prueba('El cambio de rol exige confirmación del servidor', [['perfiles', fila], ['perfiles', respuesta]], async () => {
    assert.equal((await admin.actualizarRolCuenta(cambio)).success, false)
  })
}
await prueba('Rol confirmado devuelve el perfil guardado', [['perfiles', fila], ['perfiles', { data: { ...fila.data, rol: 'profesor' } }]], async () => {
  assert.equal((await admin.actualizarRolCuenta(cambio)).data.rol, 'profesor')
})
await prueba('Un usuario no administrador no puede cambiar roles', [], async () => {
  assert.equal((await admin.actualizarRolCuenta({ ...cambio, actorEsAdmin: false })).success, false)
})
for (const respuesta of [fallo, vacio, new Error('Sin conexión')]) {
  await prueba('Guardar permisos no oculta fallos ni filas ausentes', [['permisos_profesor', respuesta]], async () => {
    assert.equal((await admin.guardarPermisosProfesor(id, {}, id)).success, false)
  })
}
await prueba('Sin permisos remotos no se reutilizan concesiones locales', [['permisos_profesor', vacio]], async () => {
  const res = await admin.obtenerPermisosProfesor(id)
  assert.equal(res.consultado, true)
  assert.equal(res.data.crear_aulas, false)
})
await prueba('Auditoría fallida no se reemplaza por eventos ficticios', [['auditoria', fallo]], async () => {
  assert.equal((await admin.obtenerHistorialCambiosRol()).success, false)
})
const modelo = { tipo: 'preguntas' }
await prueba('Aula real sin sesión no crea una evaluación local', [['evaluaciones', fallo]], async () => {
  assert.equal((await evals.crearEvaluacion({ aulaId: id, creadorId: id, titulo: 'Prueba', modelo, puedeGestionar: true })).success, false)
})
await prueba('La lectura de evaluaciones reales propaga el error', [['evaluaciones', fallo]], async () => {
  assert.equal((await evals.obtenerEvaluacionesAula(id)).success, false)
})
await prueba('Asignación sin respuesta del RPC no anuncia éxito', [['asignar_evaluacion_rf109', vacio]], async () => {
  assert.equal((await evals.asignarEvaluacion({ evaluacionId: id, alcance: 'aula' })).success, false)
})
await prueba('No se edita si no se pudieron contar los intentos', [['intentos_evaluacion', fallo]], async () => {
  assert.equal((await evals.actualizarTipoEvaluacion({ evaluacionId: id, modelo, puedeGestionar: true })).success, false)
})
await prueba('Una clave rechazada deja un error explícito de evaluación incompleta', [['evaluaciones', fila], ['preguntas', fila], ['preguntas_claves', fallo]], async () => {
  const res = await evals.crearEvaluacion({ aulaId: id, creadorId: id, titulo: 'Prueba', modelo, puedeGestionar: true,
    preguntas: [{ enunciado: 'Pregunta', opciones: [{ id: 'a', texto: 'Sí' }, { id: 'b', texto: 'No' }], respuesta_correcta: 'a' }] })
  assert.equal(res.success, false)
  assert.match(res.error, /clave/)
  assert.ok(consultas[1].pasos.find(p => p[0] === 'insert')[1].opciones)
})
await prueba('Banco de cuenta real sin sesión no usa preguntas locales', [['preguntas', fallo]], async () => {
  assert.equal((await banco.listarBancoPreguntas({ usuarioId: id })).success, false)
})
await prueba('Borrado de pregunta sin filas afectadas no anuncia éxito', [['preguntas', { data: [], error: null }]], async () => {
  assert.equal((await banco.eliminarPreguntaBanco({ preguntaId: id, autorId: id })).success, false)
})
console.log(`\n${total} pruebas de persistencia de usuarios y evaluaciones aprobadas.`)
