// Consulta de solo lectura a Supabase. No crea, modifica ni elimina registros.
// Uso: npm run verificar:cursos -- "Nombre del curso" (filtro opcional exacto).
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { loadEnvFile } from 'node:process'
import { createClient } from '@supabase/supabase-js'

const archivoEnv = fileURLToPath(new URL('../.env', import.meta.url))
if (existsSync(archivoEnv)) loadEnvFile(archivoEnv)

const url = process.env.VITE_SUPABASE_URL
const clave = process.env.SUPABASE_SECRET_KEY
if (!url || !clave) {
  console.error('Falta VITE_SUPABASE_URL o SUPABASE_SECRET_KEY en .env. También puedes consultar los cursos desde el SQL Editor de Supabase.')
  process.exit(1)
}

const cliente = createClient(url, clave, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  global: { fetch: (entrada, opciones) => fetch(entrada, { ...opciones, signal: AbortSignal.timeout(20000) }) }
})
const nombre = process.argv.slice(2).join(' ').trim()

try {
  let consulta = cliente.from('cursos')
    .select('id, nombre, aula_id, creado_en, aulas(nombre)', { count: 'exact' })
    .order('creado_en', { ascending: false })
    .limit(50)
  if (nombre) consulta = consulta.eq('nombre', nombre)
  const { data, error, count } = await consulta
  if (error) {
    console.error('No se pudo consultar Supabase. Revisa la conexión y la clave del servidor en .env.')
    if (error.code) console.error('Código de error:', error.code)
    process.exitCode = 1
  } else {
    console.log('Consulta REAL de Supabase completada (solo lectura).')
    if (nombre) console.log('Nombre exacto buscado:', nombre)
    console.table((data || []).map(curso => ({
      ID: curso.id,
      Curso: curso.nombre,
      Aula: curso.aulas?.nombre || curso.aula_id,
      Creado: curso.creado_en
    })))
    console.log(`Mostrando ${(data || []).length} de ${count ?? '?'} curso(s)${nombre ? ' con ese nombre' : ''}. Máximo 50 por consulta.`)
    console.log('El nombre mostrado es el guardado actualmente. Esta consulta comprueba los datos, no los permisos de la sesión del navegador.')
  }
} catch {
  console.error('No se pudo conectar con Supabase. Comprueba Internet y vuelve a ejecutar el comando.')
  process.exitCode = 1
}
