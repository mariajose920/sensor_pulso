# Estado de la Entrega 1: Base del sistema

**Reunión:** jueves 29 de octubre de 2026. **Fuente:** `docs/plan-entregas.md` contrastado con el historial de git (`origin/develop` y las ramas remotas), revisado el 29 de octubre.

**Criterio:** "Hecho" significa que el código del requerimiento está en `origin/develop` y su autor se identifica por los commits propios (los commits "Unir develop en…" y los "Merge pull request" son uniones, no autoría). Lo que se ve solo en el código no prueba que funcione: no se ejecutó la aplicación.

## Resumen

| Integrante | Requerimientos | Hechos | Observación |
|---|---|---|---|
| Cristóbal | RF01, RF02, RF96, RF48, RF52, RF97, RF44 | 7 de 7 | Hecho; hay 2 puntos de seguridad por revisar (ver abajo) |
| Adán | RF05, RF54, RF12 | 3 de 3 | Hecho, con scripts de prueba propios |
| Javiera | RF17, RF24, RF41 | 3 de 3 | Hecho; 3 commits de corrección todavía no están en `develop` |
| María José | RNF01, RNF03, RNF11, RNF12, RF74 | 5 de 5 | Hecho |

Los 18 requerimientos de la entrega aparecen en `develop`. Hay 37 commits propios en total entre todas las ramas (María José 16, Javiera 9, Cristóbal 7, Adán 5).

## Detalle por requerimiento

| Responsable | Req. | Qué pedía el plan | Estado | Evidencia en git | Autor del commit |
|---|---|---|---|---|---|
| Cristóbal | RF01 | Identificación del usuario | Hecho | `UserIdentifier.vue`; `06e4520` | Cristobal784 |
| Cristóbal | RF02 | Registro e inicio de sesión (Supabase Auth) | Hecho | `LoginView.vue`, `useAuth.js`; `54aff2a` | Cristobal784 |
| Cristóbal | RF96 | Solo correos `@alu.unach.cl` y `@unach.cl` | Hecho | `validators.js` (dominios y rol según dominio); `66d96c5` | Cristobal784 |
| Cristóbal | RF48 | Contraseña robusta y verificación de correo | Hecho en código | `passwordPolicy.js`, aviso "confirma tu correo" y reenvío en `useAuth.js`. El envío real del correo depende de la configuración de Supabase, que no se ve en git | Cristobal784 (rama `rf48-contrasenas-robustas`); la corrección de `resendConfirmationEmail` (`2ca5a7c`) es de mariajose920 |
| Cristóbal | RF52, RF97 | Roles admin, profesor y usuario (versión básica) | Hecho | `roles.js`, guardas de ruta en `router/index.js`, `ForbiddenView.vue`; `81a6681`, `5e3877b` | Cristobal784 |
| Cristóbal | RF44 | Primer administrador creado en código | Hecho | `scripts/seedAdmin.js`; `5a0c602` (PR #17) | Cristobal784 |
| Adán | RF05 | Firmware ESP32 que envía datos de prueba por WiFi | Hecho | `firmware/esp32_wifi_prueba`, `firmware/esp32_max30102`, `api/esp32/telemetria.js`, `scripts/simular-esp32-wifi.js`; `4215f59` | adanramos-cmd |
| Adán | RF54 | Token por dispositivo | Hecho | La API guarda el hash SHA-256 y responde 401 sin token; revocable por el administrador; `de20dd1`, prueba `test-rf54-token.js` | adanramos-cmd |
| Adán | RF12 | Vincular ESP32 y canales a cuentas | Hecho | `DispositivosView.vue`, `VinculacionCanales.vue`, `canalesService.js`, `dispositivosService.js`, rondas de 5; `2bd2884` (integrado en `eeec5b8`), prueba `test-rf12-canales.js` | adanramos-cmd |
| Javiera | RF17 | Picos, BPM, variabilidad y regularidad | Hecho, con correcciones pendientes | `usePeakDetector.js`, `ppgFilter.js`, `DeteccionPicosPanel.vue`; `9d3e57a`. Correcciones `8f89aaf` y `48f0f50` solo en la rama | Javi |
| Javiera | RF24 | Plantilla PPG normal en reposo | Hecho | `ppgMath.js`, `TemplateComparator.vue`, `ComparacionView.vue`; `8844101`, `ffe646e` (PR #1 y #3) | Javi |
| Javiera | RF41 | Simulador de señal (versión base) | Hecho, supera la versión base | `useSignalSimulator.js` con controles y arritmias (taquicardia, bradicardia); `d83f850`. Corrección `84d8b94` / `2616695` solo en la rama | Javi |
| María José | RNF01 | Web responsiva | Hecho | Barra inferior, tablas con "Ver más", `scripts/probar-responsivo.mjs`; `b4ad3d7` | mariajose920 |
| María José | RNF03 | PWA instalable | Hecho | `src/pwa/`, íconos, modo sin conexión, `scripts/probar-pwa.mjs`; `32ce129` | mariajose920 |
| María José | RNF11 | Despliegue en Vercel | Hecho | `vercel.json` con cabeceras de seguridad, `docs/RNF11-despliegue.md`, `scripts/verificar-despliegue.mjs`; `5067e62`, `7ca773c` | mariajose920 |
| María José | RNF12 | Esquema Supabase con RLS | Hecho | 9 migraciones; en el SQL completo hay 48 tablas y 48 `enable row level security`; `163d7d9`. La rama se llama `rf12-esquema-supabase` aunque corresponde a RNF12 | mariajose920 |
| María José | RF74 | Repositorio ordenado y entornos | Hecho | Hooks `.githooks`, GitHub Actions `validar.yml`, bloqueo de `main` y `develop`, escáner de secretos; `6905bec`, `83e3771` | mariajose920 |

## Pendientes y observaciones

1. **Correcciones de Javiera sin integrar.** Los commits `8f89aaf`, `48f0f50`, `84d8b94` y `2616695` (centrado del pico sistólico, `PeakOscilloscopeCanvas.vue`) están solo en `rf17-deteccion-picos` y `rf41-simulador-senal`. Faltan unirlos a `develop`.
2. **Ramas con contenido ya integrado.** `rf01`, `rf02`, `rf52` y `rf96-validacion-correo-unach` aparecen como "no unidas" porque quedaron desactualizadas; su contenido ya está en `develop` por otros PR. Se pueden cerrar o borrar.
3. **`develop` y `main` no coinciden.** `develop` tiene 24 commits que `main` no tiene, y `main` tiene 3 que `develop` no tiene. Hay que definir qué se publica el jueves.
4. **Contraseña del administrador en el repositorio (RF44).** `seedAdmin.js` trae la contraseña escrita en el código. Conviene leerla de una variable de entorno y cambiarla ahora, porque ya está en el historial.
5. **Rol tomado de `user_metadata` (RF52, RF96).** `useAuth.js` lee el rol desde `user_metadata`, y el registro lo envía el propio navegador. En Supabase ese dato lo puede modificar el usuario, por lo que alguien podría registrarse como administrador. Conviene guardar el rol en una tabla protegida por RLS y validarlo ahí. Esto es lo que se lee en el código, no se probó.
6. **Pruebas.** Solo hay scripts de prueba para la API del ESP32, RF12, RF54, PWA y responsivo. No hay pruebas para la autenticación, los roles ni el análisis de señal (RF17, RF24, RF41).
7. **Confirmación de correo (RF48).** Falta confirmar con el grupo que Supabase tiene un servicio de correo configurado; el plan lo marcaba como riesgo antes de la entrega 1.
