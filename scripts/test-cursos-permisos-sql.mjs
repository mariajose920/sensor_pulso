// Verificación estática: detecta que la migración y la instalación completa
// incluyan las mismas políticas. La prueba real de RLS requiere aplicar el SQL.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')
const migracion = leer('../supabase/migrations/20261129000100_rf101_cursos_admin.sql')
const base = leer('../supabase/sensor_pulso_base_de_datos_completa.sql')
const normalizar = texto => texto.replace(/--[^\n]*/g, '').replace(/\s+/g, ' ').trim()
const sql = normalizar(migracion)
const gestion = 'using ((select public.es_profesor_del_aula(aula_id)) or (select public.es_admin())) with check ((select public.es_profesor_del_aula(aula_id)) or (select public.es_admin()));'
assert.ok(sql.includes('alter policy cursos_gestion on public.cursos ' + gestion))
assert.ok(sql.includes('alter policy curso_est_gestion on public.curso_estudiantes ' + gestion))
assert.ok(sql.includes('alter policy invitaciones_profesor on public.invitaciones_aula ' + gestion))
assert.ok(sql.includes("alter policy aulas_crear on public.aulas with check ((select public.es_admin()) or (profesor_id = (select auth.uid()) and (select public.es_profesor()) and (select public.tiene_permiso('crear_aulas'))));"))
assert.ok(sql.includes('alter policy curso_est_ver on public.curso_estudiantes using (usuario_id = (select auth.uid()) or (select public.es_profesor_del_aula(aula_id)) or (select public.es_admin()));'))
assert.doesNotMatch(sql, /disable row level security|using\s*\(true\)|with check\s*\(true\)/i)
assert.ok(normalizar(base).endsWith(sql), 'La instalación completa debe incorporar la migración al final')
console.log('OK Políticas de cursos y asignación: dueño del aula o administrador; lectura propia del estudiante conservada.')
console.log('OK RLS permanece activo y la instalación completa incluye el mismo ajuste.')
console.log('OK El administrador también puede crear aulas y gestionar invitaciones.')
console.log('Verificación estática aprobada. Falta validar en Supabase después de aplicar la migración.')
