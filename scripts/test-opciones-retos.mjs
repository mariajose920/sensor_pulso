// Solo contenido local: verifica los IDs contra la clave SQL, sin llamar a Supabase.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { LECCIONES } from '../src/data/lecciones.js'
import { mezclarOpcionesReto } from '../src/utils/opcionesReto.js'

const sql = readFileSync(new URL('../supabase/migrations/20261114000300_rf39_retos_ingenieria.sql', import.meta.url), 'utf8')
const claves = new Map([...sql.matchAll(/\('([^']+)', '([^']+)', '([abc])'\)/g)].map(m => [m[2], m[3]]))
const original = JSON.stringify(LECCIONES)
let semilla = 42
const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647 }
let intentos = 0

for (const leccion of LECCIONES.filter(l => l.reto?.length)) {
  let anterior = leccion.reto
  for (let intento = 0; intento < 50; intento++) {
    const mostradas = mezclarOpcionesReto(anterior, azar)
    const posicionesCorrectas = []
    for (const pregunta of mostradas) {
      const base = leccion.reto.find(p => p.id === pregunta.id)
      assert.deepEqual(pregunta.opciones.map(o => o.id).sort(), base.opciones.map(o => o.id).sort())
      for (const opcion of pregunta.opciones) {
        assert.deepEqual(opcion, base.opciones.find(o => o.id === opcion.id), 'Cada ID conserva su texto')
      }
      const idCorrecto = claves.get(pregunta.id)
      assert.ok(idCorrecto, `Falta la clave SQL de ${pregunta.id}`)
      const textoCorrecto = base.opciones.find(o => o.id === idCorrecto).texto
      const elegida = pregunta.opciones.find(o => o.texto === textoCorrecto)
      assert.equal(elegida.id, idCorrecto, 'La respuesta enviada al servidor mantiene su ID original')
      posicionesCorrectas.push(pregunta.opciones.findIndex(o => o.id === idCorrecto))
      assert.notDeepEqual(pregunta.opciones.map(o => o.id), anterior.find(p => p.id === pregunta.id).opciones.map(o => o.id), 'Repetir cambia el orden visible')
    }
    // Los tres aciertos de cada lección siguen repartidos entre A, B y C.
    assert.deepEqual(posicionesCorrectas.sort(), [0, 1, 2], `${leccion.slug}: distribución equilibrada`)
    anterior = mostradas
    intentos++
  }
  console.log(`OK ${leccion.slug}: 50 intentos con opciones variadas y calificación conservada`)
}

assert.equal(JSON.stringify(LECCIONES), original, 'El contenido original no se modifica')
assert.deepEqual(mezclarOpcionesReto([]), [])
for (const fijo of [0, 0.999999]) {
  const reto = LECCIONES[0].reto
  const nuevo = mezclarOpcionesReto(reto, () => fijo)
  assert.notDeepEqual(nuevo[0].opciones.map(o => o.id), reto[0].opciones.map(o => o.id))
}
console.log(`\n${intentos} intentos comprobados. Aciertos repartidos, IDs originales y contenido intactos.`)
