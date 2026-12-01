import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parse } from '@babel/parser'
import { ref, computed } from 'vue'
import { validarCorreoInstitucional } from '../src/utils/validators.js'
import { ROLES, tienePermiso, obtenerEtiquetaPerfil } from '../src/utils/roles.js'

// Ejecuta el composable real con Auth, almacenamiento y reloj controlados.
let source = readFileSync(new URL('../src/composables/useAuth.js', import.meta.url), 'utf8')
const imports = parse(source, { sourceType: 'module' }).program.body.filter(n => n.type === 'ImportDeclaration')
for (const n of imports.reverse()) {
  source = source.slice(0, n.start) + `const { ${n.specifiers.map(s => s.local.name).join(', ')} } = mocks;` + source.slice(n.end)
}
source = source.replaceAll('export ', '').replaceAll('import.meta.env', 'mocks.env')
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor
async function escenario(sesion = null, perfil = null) {
  let listener
  const pendientes = []
  const storage = new Map([['sensor_profile', '{"es_admin":true}'], ['sensor_user', '{"id":"falso"}']])
  const supabase = { auth: {
    getSession: async () => ({ data: { session: sesion } }),
    onAuthStateChange: fn => { listener = fn },
    signInWithPassword: async () => ({ data: { session: sesion }, error: sesion ? null : new Error('Credenciales incorrectas') }),
    signOut: async () => ({ error: new Error('Sin conexión') })
  }, from: () => {
    const q = {}; for (const k of ['select', 'eq', 'update']) q[k] = () => q
    q.maybeSingle = async () => ({ data: perfil, error: null }); return q
  } }
  const mocks = {
    ref, computed, supabase, validarCorreoInstitucional, ROLES, tienePermiso, obtenerEtiquetaPerfil,
    PRIMER_ADMIN: { email: 'admin@unach.cl', password: 'solo-prueba' },
    limpiarDatosLocales: async () => {}, pacienteService: {},
    verificarEstadoBloqueo: async () => ({ bloqueado: false }),
    registrarIntentoLogin: async () => ({ bloqueado: false, intentosRestantes: 4 }),
    formatearTiempoRestante: () => '', solicitarRecuperacionContrasena: async () => {},
    obtenerPermisosProfesor: async () => ({ success: true, data: {}, consultado: true }),
    env: { DEV: false }
  }
  const localStorage = { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) }
  const ejecutar = new AsyncFunction('mocks', 'localStorage', 'setTimeout', source + '\nawait authReady; return useAuth();')
  const auth = await ejecutar(mocks, localStorage, fn => pendientes.push(fn))
  return { auth, listener, pendientes }
}
const sinSesion = await escenario()
assert.equal(sinSesion.auth.isAuthenticated.value, false)
assert.equal(sinSesion.auth.isAdmin.value, false)
console.log('OK El almacenamiento local no inicia sesión ni concede el rol administrador')
assert.equal((await sinSesion.auth.login('admin@unach.cl', 'solo-prueba')).success, false)
assert.equal(sinSesion.auth.isAuthenticated.value, false)
console.log('OK Las credenciales iniciales no crean una sesión ficticia si Auth las rechaza')
assert.equal((await sinSesion.auth.loginGoogleDemo('admin')).success, false)
console.log('OK Los accesos de demostración están deshabilitados en producción')
assert.equal((await sinSesion.auth.cerrarOtrasSesiones()).success, false)
console.log('OK Un error al revocar sesiones no se anuncia como éxito')
const sesion = { access_token: 'simulado', user: { id: 'real', email: 'docente@unach.cl', user_metadata: { rol: 'profesor' } } }
const sinPerfil = await escenario(sesion)
assert.equal(sinPerfil.auth.isProfesor.value, false)
console.log('OK El correo y los metadatos no reemplazan el rol de la base')
const administrador = await escenario(sesion, { id: 'real', rol: 'usuario', es_admin: true, nombre: 'Admin' })
assert.equal(administrador.auth.isAdmin.value, true)
assert.equal(administrador.auth.tienePermisoProfesor('crear_aulas'), true)
console.log('OK El administrador real conserva todos los permisos aunque no tenga rol profesor')
assert.equal(administrador.listener('SIGNED_OUT', null), undefined)
await administrador.pendientes[0]()
await Promise.resolve()
assert.equal(administrador.auth.isAuthenticated.value, false)
assert.equal(administrador.auth.isAdmin.value, false)
console.log('OK El evento de cierre elimina la sesión y los permisos sin bloquear Auth')
console.log('\n7 pruebas de sesión y roles aprobadas.')
