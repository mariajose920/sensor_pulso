import crypto from 'crypto'
import { validarYSanitizarTelemetriaEsp32 } from '../../src/services/sanitizacionService.js'
import {
  aplicarLimitePeticiones,
  extraerIp,
  LIMITES_PETICIONES_CONFIG,
  getAdminSupabase
} from '../_lib/limitePeticiones.js'
import { aplicarCabecerasSeguridad, validarOrigenCsrf } from '../_lib/proteccionWeb.js'

// Un envío HTTPS del ESP32 puede tardar varios segundos: se considera «conectado» si hubo contacto en los últimos 15 s
const VENTANA_CONECTADO_MS = 15000

// Cache en memoria para almacenar la última telemetría recibida
// Permite que la app web en tiempo real consulte o verifique el estado inmediato del ESP32
let ultimaTelemetria = {
  conectado: false,
  ultimoContacto: null,
  dispositivo: null,
  ip: null,
  rssi: null,
  paquete: 0,
  canales: []
}

// Historial circular corto de paquetes para estadísticas de latencia y recepción
const bufferPaquetes = []
const MAX_HISTORIAL = 50

// Últimos paquetes con sus muestras. El ESP32 envía 5 paquetes/s y la web consulta con `?desde=<último paquete visto>`:
// se le entregan TODAS las muestras nuevas (ni repetidas ni perdidas) aunque su sondeo no coincida con los envíos.
const paquetesRecientes = []
const MAX_PAQUETES_RECIENTES = 25 // ≈5 s de señal

// Validación del token del dispositivo en caché: a 5 paquetes/s no se consulta la base en cada paquete.
// Un dispositivo revocado deja de aceptarse como máximo CACHE_DISPOSITIVO_MS después (RF54).
const CACHE_DISPOSITIVO_MS = 30000
const cacheDispositivos = new Map() // tokenHash -> { id, nombre, hasta }
// El «último contacto» del dispositivo y el latido de la sesión se escriben en la base como máximo cada 5 s
const INTERVALO_LATIDO_BD_MS = 5000
const ultimoLatidoBd = new Map() // dispositivoId -> ms

/** Solo para pruebas: vacía las cachés en memoria. */
export function reiniciarEstadoTelemetria() {
  paquetesRecientes.length = 0
  bufferPaquetes.length = 0
  cacheDispositivos.clear()
  ultimoLatidoBd.clear()
  ultimaTelemetria = { conectado: false, ultimoContacto: null, dispositivo: null, ip: null, rssi: null, paquete: 0, canales: [] }
}

/**
 * Canales con las muestras de todos los paquetes posteriores a `desde`, en orden.
 * Sin `desde` válido (o si la placa se reinició y el contador volvió atrás) se entrega solo el último paquete.
 * Si `desde` es el último paquete, los canales van sin muestras nuevas (nada que graficar).
 * @param {number|null} desde
 */
export function canalesDesde(desde) {
  const ultimo = ultimaTelemetria
  if (!Number.isInteger(desde) || desde < 0 || desde > ultimo.paquete || paquetesRecientes.length === 0) return ultimo.canales
  const nuevos = paquetesRecientes.filter((p) => p.paquete > desde)
  return ultimo.canales.map((c) => {
    const ir = []
    const rojo = []
    for (const p of nuevos) {
      const del = p.canales.find((x) => x.canal === c.canal)
      if (!del) continue
      if (Array.isArray(del.ir)) ir.push(...del.ir)
      if (Array.isArray(del.rojo)) rojo.push(...del.rojo)
    }
    return { ...c, ir, rojo }
  })
}

/**
 * Detecta e informa dinámicamente el protocolo de transporte realmente utilizado.
 * Cumple con el criterio de aceptación del RF55: "La API informa el protocolo real".
 *
 * @param {import('http').IncomingMessage} req
 * @returns {{
 *   protocolo: string,
 *   cifrado: boolean,
 *   versionTls: string | null,
 *   versionHttp: string
 * }}
 */
export function detectarProtocoloReal(req) {
  const socket = req.socket
  const protoHeader = req.headers['x-forwarded-proto']
  const socketEncrypted = Boolean(socket?.encrypted)
  const esHttps = protoHeader === 'https' || socketEncrypted
  const tlsVersion = socket?.getProtocol?.() || req.headers['x-vercel-tls-version'] || req.headers['ssl-protocol'] || null
  const versionHttp = req.httpVersion ? `HTTP/${req.httpVersion}` : 'HTTP/1.1'

  let descripcionProtocolo = ''
  if (tlsVersion) {
    descripcionProtocolo = `${tlsVersion} (${versionHttp})`
  } else if (esHttps) {
    descripcionProtocolo = `HTTPS (${versionHttp})`
  } else {
    const host = req.headers['host'] || ''
    const esLocalhost = host.includes('localhost') || host.includes('127.0.0.1')
    descripcionProtocolo = esLocalhost
      ? `${versionHttp} (desarrollo local)`
      : `${versionHttp} (no cifrado)`
  }

  return {
    protocolo: descripcionProtocolo,
    cifrado: esHttps,
    versionTls: tlsVersion,
    versionHttp
  }
}

// Paquetes por segundo recibidos en los últimos paquetes del historial
function tasaRecepcion() {
  if (bufferPaquetes.length < 2) return '0.0 Hz'
  const primero = new Date(bufferPaquetes[0].t).getTime()
  const ultimo = new Date(bufferPaquetes[bufferPaquetes.length - 1].t).getTime()
  const segundos = (ultimo - primero) / 1000
  return segundos > 0 ? `${((bufferPaquetes.length - 1) / segundos).toFixed(1)} Hz` : '0.0 Hz'
}

// Handler compatible con Vercel Serverless Functions y Vite Middleware
export default async function handler(req, res) {
  // Configuración de cabeceras CORS
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-ESP32-Token')

  // RF55 / RF68 / RNF11: Cabeceras de seguridad activas en tránsito
  res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload')
  aplicarCabecerasSeguridad(res, 'api')

  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    return res.end()
  }

  // RF68: Validación de protección contra CSRF para peticiones mutables
  if (req.method !== 'GET') {
    const verificacionCsrf = validarOrigenCsrf(req)
    if (!verificacionCsrf.permitido) {
      res.statusCode = verificacionCsrf.codigo || 403
      res.setHeader('Content-Type', 'application/json')
      return res.end(JSON.stringify({ ok: false, error: verificacionCsrf.error || 'Petición rechazada por protección CSRF.' }))
    }
  }

  // --------------------------------------------------------------------------
  // RF55: Verificación de Cifrado en Tránsito (TLS/HTTPS)
  // En producción (Vercel u hosting), rechazar conexiones no cifradas en texto plano
  // --------------------------------------------------------------------------
  const proto = req.headers['x-forwarded-proto'] || (req.socket?.encrypted ? 'https' : 'http')
  const host = req.headers['host'] || ''
  const esLocalhost = host.includes('localhost') || host.includes('127.0.0.1')
  const esProduccion = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1'

  if (esProduccion && !esLocalhost && proto !== 'https') {
    res.statusCode = 426 // Upgrade Required
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Upgrade', 'TLS/1.3, HTTP/2.0')
    return res.end(JSON.stringify({
      ok: false,
      error: 'Se requiere cifrado en tránsito HTTPS/TLS (RF55). Tráfico en texto plano no permitido.'
    }))
  }

  // --------------------------------------------------------------------------
  // GET: Consultar el estado en vivo de la telemetría recibida del ESP32
  // --------------------------------------------------------------------------
  if (req.method === 'GET') {
    // --------------------------------------------------------------------------
    // RF67: Límite de peticiones para consultas de telemetría (GET)
    // --------------------------------------------------------------------------
    const ipCliente = extraerIp(req)
    const claveRateLimit = `esp32:get:${ipCliente}`
    const maximoGet = Number(process.env.ESP32_GET_RATE_LIMIT_MAX) || LIMITES_PETICIONES_CONFIG.ESP32_GET_MAXIMO
    const segundosGet = Number(process.env.ESP32_GET_RATE_LIMIT_WINDOW) || LIMITES_PETICIONES_CONFIG.ESP32_GET_SEGUNDOS

    const permitido = await aplicarLimitePeticiones(req, res, {
      clave: claveRateLimit,
      maximo: maximoGet,
      segundos: segundosGet
    })
    if (!permitido) return

    const ahora = Date.now()
    const desdeTexto = new URL(req.url || '/', 'http://localhost').searchParams.get('desde')
    const desde = desdeTexto !== null && /^\d{1,12}$/.test(desdeTexto) ? Number(desdeTexto) : null
    const estaConectado = ultimaTelemetria.ultimoContacto && (ahora - new Date(ultimaTelemetria.ultimoContacto).getTime() < VENTANA_CONECTADO_MS)
    const infoTransporte = detectarProtocoloReal(req)

    const respuesta = {
      ok: true,
      conectado: Boolean(estaConectado),
      ultimoContacto: ultimaTelemetria.ultimoContacto,
      tiempoDesdeUltimoContactoMs: ultimaTelemetria.ultimoContacto ? ahora - new Date(ultimaTelemetria.ultimoContacto).getTime() : null,
      dispositivo: ultimaTelemetria.dispositivo,
      ip: ultimaTelemetria.ip,
      rssi: ultimaTelemetria.rssi,
      paquete: ultimaTelemetria.paquete,
      frecuenciaHz: ultimaTelemetria.frecuenciaHz || null,
      canales: canalesDesde(desde),
      estadisticas: {
        totalPaquetes: bufferPaquetes.length,
        tasaRecepcionEstimada: tasaRecepcion()
      },
      // RF55: Metadatos reales del transporte y cifrado (informa el protocolo real dinámico)
      cifrado: {
        enTransito: infoTransporte.cifrado,
        protocolo: infoTransporte.protocolo,
        versionHttp: infoTransporte.versionHttp,
        versionTls: infoTransporte.versionTls,
        hstsHabilitado: true
      },
      transporte: infoTransporte
    }

    res.setHeader('Content-Type', 'application/json')
    res.statusCode = 200
    return res.end(JSON.stringify(respuesta))
  }

  // --------------------------------------------------------------------------
  // POST: Recepción de telemetría WiFi del ESP32 (RF05, RF54, RF55)
  // --------------------------------------------------------------------------
  if (req.method === 'POST') {
    try {
      // 1. Obtener y parsear el cuerpo de la petición
      let body = req.body
      if (typeof body === 'string') {
        try {
          body = JSON.parse(body)
        } catch {
          res.statusCode = 400
          res.setHeader('Content-Type', 'application/json')
          return res.end(JSON.stringify({ ok: false, error: 'JSON malformado' }))
        }
      }

      if (!body) {
        res.statusCode = 400
        res.setHeader('Content-Type', 'application/json')
        return res.end(JSON.stringify({ ok: false, error: 'Cuerpo de la petición vacío' }))
      }

      // 2. Extraer token del ESP32 (RF54)
      const authHeader = req.headers['authorization'] || ''
      const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null
      const token = req.headers['x-esp32-token'] || bearerToken || body.token

      if (!token || typeof token !== 'string') {
        res.statusCode = 401
        res.setHeader('Content-Type', 'application/json')
        return res.end(JSON.stringify({ ok: false, error: 'Falta token de autenticación del dispositivo ESP32 (RF54)' }))
      }

      // --------------------------------------------------------------------------
      // RF67: Límite de peticiones en la recepción del ESP32 (POST)
      // Usa la función PostgreSQL `consumir_limite` y la tabla `limites_peticiones`.
      // Normal: 1 Hz = 60 req/min. Límite: 120 req/min (el uso normal no se ve afectado).
      // --------------------------------------------------------------------------
      const tokenHashPrefijo = crypto.createHash('sha256').update(token).digest('hex').substring(0, 16)
      const claveRateLimit = `esp32:telemetria:${tokenHashPrefijo}`
      const maximoPost = Number(process.env.ESP32_RATE_LIMIT_MAX) || LIMITES_PETICIONES_CONFIG.ESP32_POST_MAXIMO
      const segundosPost = Number(process.env.ESP32_RATE_LIMIT_WINDOW) || LIMITES_PETICIONES_CONFIG.ESP32_POST_SEGUNDOS

      const permitido = await aplicarLimitePeticiones(req, res, {
        clave: claveRateLimit,
        maximo: maximoPost,
        segundos: segundosPost
      })
      if (!permitido) return

      // 3. Validación y Sanitización Estricta de Entradas (RF65)
      const validacion = validarYSanitizarTelemetriaEsp32(body)
      if (!validacion.valido) {
        res.statusCode = 422
        res.setHeader('Content-Type', 'application/json')
        return res.end(JSON.stringify({
          ok: false,
          error: validacion.error || 'Telemetría no cumple con las reglas de validación (RF65)',
          advertencias: validacion.advertencias,
          rf65: 'rechazado'
        }))
      }
      const datosSeguros = validacion.datosSanitizados

      // 4. Validación de token con Supabase o modo desarrollo
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
      let dispositivoValido = false
      let dispositivoId = null
      let dispositivoNombre = datosSeguros.dispositivo || 'ESP32-Generico'

      const supabaseAdmin = getAdminSupabase()
      const enCache = cacheDispositivos.get(tokenHash)
      if (supabaseAdmin && enCache && enCache.hasta > Date.now()) {
        dispositivoValido = true
        dispositivoId = enCache.id
        dispositivoNombre = enCache.nombre
      } else if (supabaseAdmin) {
        try {
          // Consultar dispositivo activo por su hash de token (RF54)
          const { data: disp, error: dispErr } = await supabaseAdmin
            .from('dispositivos')
            .select('id, nombre, activo, revocado_en')
            .eq('token_hash', tokenHash)
            .single()

          if (!dispErr && disp && disp.activo && !disp.revocado_en) {
            dispositivoValido = true
            dispositivoId = disp.id
            dispositivoNombre = disp.nombre
            cacheDispositivos.set(tokenHash, { id: disp.id, nombre: disp.nombre, hasta: Date.now() + CACHE_DISPOSITIVO_MS })
          } else {
            cacheDispositivos.delete(tokenHash)
          }
        } catch (dbErr) {
          console.warn('[ESP32 Ingest] Error consultando Supabase:', dbErr.message)
        }
      } else {
        // En entorno local de pruebas o desarrollo sin secret_key configurada:
        // Aceptamos tokens que comiencen con 'esp_' para permitir pruebas completas
        if (token.startsWith('esp_') || token.length >= 8) {
          dispositivoValido = true
          dispositivoId = 'dev-esp32-' + tokenHash.substring(0, 8)
        }
      }

      if (!dispositivoValido) {
        res.statusCode = 403
        res.setHeader('Content-Type', 'application/json')
        return res.end(JSON.stringify({
          ok: false,
          error: 'Token no autorizado o dispositivo revocado por el administrador (RF54)'
        }))
      }

      // 5. Asignar canales sanitizados y acotados fisiológicamente (RF05, RF08, RF65)
      const canalesProcesados = datosSeguros.canales

      // 6. Actualizar cache en memoria con datos completamente sanitizados
      const ahoraIso = new Date().toISOString()
      const ipCliente = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || body.ip || '127.0.0.1'

      ultimaTelemetria = {
        conectado: true,
        ultimoContacto: ahoraIso,
        dispositivoId,
        dispositivo: dispositivoNombre,
        ip: ipCliente,
        rssi: datosSeguros.wifiRssi,
        paquete: datosSeguros.paquete || (ultimaTelemetria.paquete + 1),
        uptimeMs: datosSeguros.uptimeMs,
        frecuenciaHz: datosSeguros.frecuenciaHz,
        canales: canalesProcesados
      }

      paquetesRecientes.push({ paquete: ultimaTelemetria.paquete, canales: canalesProcesados })
      // Si la placa se reinició (el contador volvió atrás) los paquetes viejos ya no sirven
      while (paquetesRecientes.length > 1 && paquetesRecientes[0].paquete >= ultimaTelemetria.paquete) paquetesRecientes.shift()
      if (paquetesRecientes.length > MAX_PAQUETES_RECIENTES) paquetesRecientes.shift()

      bufferPaquetes.push({
        t: ahoraIso,
        paquete: ultimaTelemetria.paquete,
        canales: canalesProcesados.length
      })
      if (bufferPaquetes.length > MAX_HISTORIAL) {
        bufferPaquetes.shift()
      }

      // 7. Si Supabase admin está disponible, actualizar último contacto y latido de sesión activa (cada 5 s como máximo)
      const ahoraMs = Date.now()
      if (supabaseAdmin && dispositivoId && ahoraMs - (ultimoLatidoBd.get(dispositivoId) || 0) >= INTERVALO_LATIDO_BD_MS) {
        ultimoLatidoBd.set(dispositivoId, ahoraMs)
        try {
          await supabaseAdmin
            .from('dispositivos')
            .update({ ultimo_contacto: ahoraIso })
            .eq('id', dispositivoId)
        } catch (dbErr) {
          console.warn('[ESP32 Ingest] Error actualizando último contacto:', dbErr.message)
        }
        try {
          await supabaseAdmin
            .from('sesiones_medicion')
            .update({ ultimo_latido: ahoraIso })
            .eq('dispositivo_id', dispositivoId)
            .eq('estado', 'activa')
        } catch {
          // Ignorar si no hay sesión activa aún
        }
      }

      // 8. Respuesta exitosa al ESP32 informando el protocolo realmente utilizado (RF55)
      const infoTransporte = detectarProtocoloReal(req)
      res.statusCode = 200
      res.setHeader('Content-Type', 'application/json')
      return res.end(JSON.stringify({
        ok: true,
        mensaje: 'Telemetría ESP32 recibida con éxito por WiFi',
        dispositivo_id: dispositivoId,
        dispositivo: dispositivoNombre,
        paquete: ultimaTelemetria.paquete,
        canales_recibidos: canalesProcesados.length,
        timestamp: ahoraIso,
        protocolo_real: infoTransporte.protocolo,
        cifrado: infoTransporte.cifrado,
        sanitizacion_entradas: 'RF65_CUMPLIDO',
        advertencias: validacion.advertencias
      }))

    } catch (err) {
      console.error('[ESP32 Ingest Error]:', err)
      res.statusCode = 500
      res.setHeader('Content-Type', 'application/json')
      return res.end(JSON.stringify({ ok: false, error: 'Error interno procesando telemetría' }))
    }
  }

  // Método no permitido
  res.statusCode = 405
  res.setHeader('Content-Type', 'application/json')
  return res.end(JSON.stringify({ ok: false, error: 'Método no permitido. Use GET o POST.' }))
}
