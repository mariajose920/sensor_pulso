/**
 * RNF04 — Gráfica inmediata al apoyar el dedo (WiFi).
 * - La API guarda los últimos paquetes y GET ?desde=N entrega TODAS las muestras posteriores a N (sin repetir ni perder).
 * - El servicio web pide ?desde= el último paquete visto y no repite muestras de un paquete ya graficado.
 * - La gráfica recibe las muestras de a poco (requestAnimationFrame), al ritmo real, sin atrasarse más de 0,4 s.
 * - El firmware envía cada 200 ms con conexión TLS persistente y grafica la onda desde que se apoya el dedo.
 */
import { readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const aqui = dirname(fileURLToPath(import.meta.url))
let ok = 0
let mal = 0
async function prueba(nombre, fn) {
  try {
    const r = await fn()
    if (r === false) throw new Error('condición falsa')
    ok++; console.log(`  ✓ ${nombre}`)
  } catch (e) {
    mal++; console.log(`  ✗ ${nombre}: ${e.message}`)
  }
}

delete process.env.SUPABASE_SECRET_KEY
delete process.env.SUPABASE_SERVICE_ROLE_KEY
const api = await import('../api/esp32/telemetria.js')

function respuesta() {
  return {
    statusCode: 0, cuerpo: '', cabeceras: {},
    setHeader(k, v) { this.cabeceras[k] = v },
    end(c) { this.cuerpo = c || ''; return this }
  }
}
async function post(paquete, ir) {
  const res = respuesta()
  await api.default({
    method: 'POST', url: '/api/esp32/telemetria',
    headers: { host: 'localhost:5173', 'x-esp32-token': 'esp_prueba_rnf04', 'content-type': 'application/json' },
    socket: { remoteAddress: '127.0.0.1' },
    body: { dispositivo: 'ESP32', paquete, frecuencia_hz: 50, canales: [{ canal: 1, activo: true, bpm: 70, spo2: 98, calidad: 'regular', ir, rojo: ir.map((v) => v - 3000) }] }
  }, res)
  return res
}
async function get(desde) {
  const res = respuesta()
  await api.default({
    method: 'GET', url: desde === undefined ? '/api/esp32/telemetria' : `/api/esp32/telemetria?desde=${desde}`,
    headers: { host: 'localhost:5173' }, socket: { remoteAddress: '127.0.0.2' }
  }, res)
  return JSON.parse(res.cuerpo)
}
const bloque = (inicio) => Array.from({ length: 10 }, (_, i) => 24000 + inicio + i)

console.log('\n--- API: ?desde= ---')
api.reiniciarEstadoTelemetria()
await post(1, bloque(0))
await post(2, bloque(10))
await post(3, bloque(20))

await prueba('sin ?desde= entrega solo el último paquete (compatibilidad)', async () => {
  const d = await get()
  return d.paquete === 3 && d.canales[0].ir.length === 10 && d.canales[0].ir[0] === 24020
})
await prueba('?desde=1 entrega los paquetes 2 y 3 en orden (20 muestras, ir y rojo)', async () => {
  const d = await get(1)
  const c = d.canales[0]
  return c.ir.length === 20 && c.ir[0] === 24010 && c.ir[19] === 24029 && c.rojo.length === 20 && c.bpm === 70
})
await prueba('?desde= el último paquete: sin muestras nuevas', async () => {
  const d = await get(3)
  return d.canales[0].ir.length === 0 && d.paquete === 3
})
await prueba('?desde= mayor que el último (la placa se reinició): entrega el último paquete', async () => {
  const d = await get(99)
  return d.canales[0].ir.length === 10
})
await prueba('?desde= inválido se ignora', async () => {
  const d = await get('abc')
  return d.canales[0].ir.length === 10
})
await prueba('la placa se reinicia (contador vuelve a 1): no se mezclan paquetes viejos', async () => {
  await post(1, bloque(100))
  await post(2, bloque(110))
  const d = await get(1)
  return d.canales[0].ir.length === 10 && d.canales[0].ir[0] === 24110
})

console.log('\n--- Servicio web: sondeo y reproducción suave ---')
const cuadros = []
globalThis.requestAnimationFrame = (fn) => { cuadros.push(fn); return cuadros.length }
globalThis.cancelAnimationFrame = () => {}
globalThis.sessionStorage = { getItem: () => 'wifi', setItem: () => {} }
const urls = []
let siguiente = null
globalThis.fetch = async (url) => {
  urls.push(url)
  return { ok: true, json: async () => siguiente }
}
const svc = await import('../src/services/esp32Service.js')
let reloj = 1000
function correrCuadros(ms) {
  // Ejecuta cuadros de 16 ms durante `ms`
  const fin = reloj + ms
  while (reloj < fin && cuadros.length) {
    reloj += 16
    const fn = cuadros.shift()
    fn(reloj)
  }
}
const paqueteWeb = (paquete, ir) => ({
  ok: true, conectado: true, ultimoContacto: new Date(Date.now() + paquete).toISOString(), paquete, frecuenciaHz: 50,
  canales: [{ canal: 1, activo: true, bpm: 0, spo2: 0, calidad: 'regular', ir, rojo: ir }]
})

await prueba('el sondeo por defecto es cada 200 ms', () => svc.INTERVALO_SONDEO_WIFI_MS === 200)
svc.seleccionarFuente('wifi')
svc.iniciarNuevaMedicionCanal()

await prueba('primera consulta sin ?desde=, la siguiente con ?desde= el último paquete', async () => {
  siguiente = paqueteWeb(5, bloque(0))
  await svc.consultarTelemetriaWiFi()
  siguiente = paqueteWeb(6, bloque(10))
  await svc.consultarTelemetriaWiFi()
  return urls[0] === '/api/esp32/telemetria' && urls[1] === '/api/esp32/telemetria?desde=5'
})
await prueba('las muestras pasan a la gráfica de a poco (no las 20 de golpe)', () => {
  const antes = svc.senalBuffer.ir.length
  correrCuadros(16)
  const tras1 = svc.senalBuffer.ir.length
  return antes === 0 && tras1 >= 1 && tras1 < 20
})
await prueba('al ritmo real terminan de dibujarse (20 muestras a 50 Hz ≈ 0,4 s)', () => {
  correrCuadros(600)
  return svc.senalBuffer.ir.length === 20 && svc.senalBuffer.ir[19] === 24019
})
await prueba('un paquete repetido no duplica muestras', async () => {
  siguiente = paqueteWeb(6, bloque(10))
  await svc.consultarTelemetriaWiFi()
  correrCuadros(600)
  return svc.senalBuffer.ir.length === 20
})
await prueba('con una ráfaga grande la gráfica no queda más de 0,4 s atrasada', async () => {
  siguiente = paqueteWeb(7, Array.from({ length: 100 }, (_, i) => 25000 + i))
  await svc.consultarTelemetriaWiFi()
  correrCuadros(16)
  // 100 en cola, máximo 20 pendientes (0,4 s a 50 Hz): ya se dibujaron al menos 80
  return svc.senalBuffer.ir.length >= 20 + 80
})
svc.detenerSondeoWiFi()

console.log('\n--- Firmware ---')
const ino = readFileSync(join(aqui, '..', 'firmware', 'esp32_wifi_prueba', 'esp32_wifi_prueba.ino'), 'utf8')
await prueba('envía un paquete cada 200 ms', () => /INTERVALO_ENVIO_MS = 200;/.test(ino) && /millis\(\) - ultimoEnvio >= INTERVALO_ENVIO_MS/.test(ino))
await prueba('conexión TLS persistente (keep-alive) y con validación de certificado', () =>
  /static WiFiClientSecure clienteSeguro;/.test(ino) && /http\.setReuse\(true\)/.test(ino) && /setCACert\(ROOT_CA_CERTIFICATE\)/.test(ino) && !/setInsecure\(\)/.test(ino))
await prueba('la onda se grafica desde que se apoya el dedo (también en el calentamiento)', () =>
  /onda = emaIr - ir;/.test(ino) && /onda = filtrado;/.test(ino) && /float contribucion = conOnda \? onda : 0;/.test(ino))

console.log('\n--- Indicador «Calibrando pulso» ---')
const { inicioCalibracion, progresoCalibracion, SEGUNDOS_CALIBRACION } = await import('../src/utils/graficasCanales.js')
await prueba('sin dedo no calibra', () => inicioCalibracion(null, { calidad: 'sin_dedo', bpm: null, hayMuestras: true }, 5000) === null)
await prueba('sin muestras no calibra', () => inicioCalibracion(null, { calidad: 'regular', bpm: null, hayMuestras: false }, 5000) === null)
await prueba('dedo apoyado sin pulso: empieza a calibrar en ese instante', () => inicioCalibracion(null, { calidad: 'regular', bpm: null, hayMuestras: true }, 5000) === 5000)
await prueba('sigue calibrando desde el mismo inicio', () => inicioCalibracion(5000, { calidad: 'regular', bpm: null, hayMuestras: true }, 9000) === 5000)
await prueba('con pulso termina la calibración', () => inicioCalibracion(5000, { calidad: 'buena', bpm: 72, hayMuestras: true }, 9000) === null)
await prueba('el porcentaje avanza con el tiempo', () => progresoCalibracion(0, 0) === 0 && progresoCalibracion(0, SEGUNDOS_CALIBRACION * 500) === 50)
await prueba('nunca llega a 100 % sin pulso (tope 95 %)', () => progresoCalibracion(0, 60000) === 95)
await prueba('sin calibración no hay porcentaje', () => progresoCalibracion(null, 1000) === null)
const vue = readFileSync(join(aqui, '..', 'src', 'components', 'GraficasCanalesPropios.vue'), 'utf8')
await prueba('la gráfica muestra la ruedita y el porcentaje sobre la curva (que sigue visible)', () =>
  /class="calibrando"/.test(vue) && /class="ruedita"/.test(vue) && /Calibrando pulso… \{\{ d\.calibracion \}\} %/.test(vue))

console.log(`\n${ok} bien, ${mal} mal`)
process.exit(mal ? 1 : 0)
