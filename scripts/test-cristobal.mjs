import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

// Una ejecución por proceso evita compartir mocks o almacenamiento entre pruebas.
const pruebas = [
  'auth-sesion-real', 'gestion-persistencia', 'acceso-sin-sesion',
  'aulas-persistencia', 'cursos-permisos-sql', 'aulas-masivo',
  'rf104-asignacion-eliminar', 'rf104-asignar', 'rf105-crear-evaluacion',
  'rf106-tipos', 'rf107-calificacion', 'rf108-banco-preguntas',
  'tiempo-evaluacion', 'rf38-lecciones', 'opciones-retos',
  'rf50-bloqueo', 'medicion-flujo-docente', 'invitaciones-lote'
]
let fallos = 0
for (const nombre of pruebas) {
  const codigo = `globalThis.fetch = async () => { throw new Error('Red desactivada en pruebas locales') }; await import('./scripts/test-${nombre}.mjs')`
  const resultado = spawnSync(process.execPath, ['--input-type=module', '-e', codigo], {
    cwd: fileURLToPath(new URL('../', import.meta.url)), encoding: 'utf8', timeout: 45000
  })
  const ok = resultado.status === 0
  console.log(`${ok ? 'OK' : 'FALLO'} ${nombre}`)
  if (!ok) {
    fallos++
    console.error(resultado.stdout, resultado.stderr, resultado.error?.message || '')
  }
}
console.log(`\n${pruebas.length - fallos}/${pruebas.length} grupos aprobados. Sin acceso a datos reales.`)
process.exitCode = fallos ? 1 : 0
