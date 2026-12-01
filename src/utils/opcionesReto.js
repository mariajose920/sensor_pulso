import { barajar } from './practica.js'

/**
 * Cambia las posiciones visibles, conservando el ID que corrige Supabase.
 * Las preguntas con las mismas opciones (a/b/c) comparten una permutación:
 * así se conserva el reparto de aciertos entre posiciones de cada lección.
 * Devuelve copias y evita repetir el orden del intento anterior.
 */
export function mezclarOpcionesReto(preguntas, azar = Math.random) {
  const ordenes = new Map()
  return preguntas.map(pregunta => {
    const ids = pregunta.opciones.map(opcion => opcion.id)
    const grupo = JSON.stringify([...ids].sort())
    if (!ordenes.has(grupo)) {
      const orden = barajar(ids, azar)
      if (orden.length > 1 && orden.every((id, indice) => id === ids[indice])) {
        orden.push(orden.shift())
      }
      ordenes.set(grupo, orden)
    }
    const porId = new Map(pregunta.opciones.map(opcion => [opcion.id, opcion]))
    return { ...pregunta, opciones: ordenes.get(grupo).map(id => porId.get(id)) }
  })
}
