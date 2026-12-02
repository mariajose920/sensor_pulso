# Taller 3 – Cláusula 7 (Soporte) de ISO/IEC 27001 · Proyecto sensor_pulso

**Proyecto:** sensor_pulso, plataforma web educativa (PWA) para que los estudiantes aprendan de forma visual sobre la frecuencia cardíaca y la SpO₂. El estudiante estudia de manera autónoma en el apartado de aprendizaje (lecciones, simulador, práctica y repaso) y mide con un ESP32 y sensores MAX30102 conectados por WiFi. Después, el profesor lo cita a un aula, donde le asigna evaluaciones, trabajos y tests de entrada y de salida.
**Asignatura:** Programación Web y Gestión de Ciberseguridad · Universidad Adventista de Chile (UNACH).
**Equipo:** Cristóbal, Javiera, Adán y María José Vilches (líder del equipo). **Docente de la asignatura:** Darío Sandoval.

## Cómo se relaciona este informe con la ISO 27001

La cláusula 7 (Soporte) pide que la organización tenga lo necesario para que el sistema de gestión de seguridad (SGSI) funcione: recursos (7.1), personas competentes (7.2), personas conscientes de la seguridad (7.3), comunicación (7.4) e información documentada (7.5). En este informe aplicamos esas cinco partes a sensor_pulso. Los controles del Anexo A que se nombran son los mismos que ya usa el documento de requerimientos del proyecto (sección 1.15), y cada uno se liga a los requerimientos funcionales (RF) que lo cumplen en el software.

Aunque el foco del sistema es el aprendizaje, al medir con el sensor maneja **datos de salud** (pulso y saturación de oxígeno) de estudiantes y profesores, que son datos sensibles. Por eso la seguridad está pensada desde los requerimientos: roles y mínimo privilegio (RF52, RF97, RF98), consentimiento informado (RF04, RF76), cifrado (RF55, RF116), auditoría (RF62), protección de la cuenta (RF48 a RF51) y manejo de secretos (RF69).

---

## 7.1 Recursos

**Propósito de esta sección:** contar con los recursos humanos, tecnológicos y de infraestructura necesarios para desarrollar y mantener el sistema de forma segura, y dejar claro cuánto cuestan.

**Tamaño del sistema:** lo usan estudiantes (correo `@alu.unach.cl`), profesores (`@unach.cl`) y administradores. Un aula puede tener hasta 100 estudiantes (RNF04, RNF09) y el proyecto cuenta con un ESP32 con hasta 5 sensores (5 canales), por lo que mide a 5 estudiantes a la vez, y ese es el límite del proyecto. Quien no esté midiendo en ese momento puede resolver con el simulador, un CSV o una señal de referencia (RF110, RF111). Todo corre en la nube (Vercel y Supabase) y el único equipo físico es el ESP32 con sus sensores. El plazo de trabajo son seis entregas hasta el 18 de noviembre de 2026.

### 7.1.1 Recursos humanos

Somos cuatro personas y cada una se encarga de un área del sistema. Ninguna tiene dedicación exclusiva a seguridad, por lo que cada una cuida la seguridad de lo que desarrolla. María José Vilches lidera el equipo, coordina el trabajo y prepara las dos reuniones de entrega de cada semana. El docente Darío Sandoval guía y evalúa el proyecto.

| Persona | Área del proyecto | Qué cuida en seguridad | Control Anexo A |
|---|---|---|---|
| Darío Sandoval | Docente de la asignatura | Guía y evalúa el proyecto; es el enlace con la universidad | A.5.2 (roles y responsabilidades) |
| Cristóbal | Usuarios y roles, aulas, cursos y evaluaciones | Registro e inicio de sesión, roles, permisos de profesores y acceso por aula (RF02, RF52, RF97 a RF103) | A.5.15 a A.5.18 |
| Javiera | Análisis de señal, alertas, comparación, consentimiento, privacidad, auditoría y derechos | Consentimiento, protección de datos de salud, registro de auditoría y notificación de brechas (RF04, RF58, RF62, RF92) | A.5.34, A.8.15 |
| Adán | ESP32, SpO₂, tiempo real y seguridad de la infraestructura y de los datos de entrada | Token de cada ESP32, validación de lo que llega por WiFi, límite de peticiones y cifrado en tránsito (RF54, RF55, RF65 a RF67) | A.8.24, A.8.26 |
| María José Vilches | Líder del equipo y coordinación de las entregas. Estructura web, base de datos, administración, aprendizaje, informes, galería y despliegue | Coordinar al equipo y las decisiones de seguridad. Base de datos con RLS, repositorio, despliegue y cabeceras de seguridad (RNF11, RNF12, RF74) | A.5.2, A.8.4, A.8.9, A.8.31 |

También participan como usuarios del sistema el **administrador** y los **profesores**, que operan la plataforma con permisos propios (ver 7.2.2). El primer administrador se crea en el código (RF44) y luego asigna roles desde su panel (RF45).

### 7.1.2 Tabla de recursos DevSecOps

DevSecOps significa incluir la seguridad en todo el ciclo de desarrollo y despliegue del software (programar, probar, publicar y operar), en vez de revisarla recién al final. Por eso esta tabla agrupa los recursos del proyecto por categoría y los clasifica como CapEx (inversión de capital) u OpEx (gasto operativo). Los costos están en pesos chilenos.

| Categoría | Recurso | Para qué lo usamos y qué control apoya | Tipo de costo | Costo |
|---|---|---|---|---|
| Infraestructura Cloud (base de datos) | **Supabase**, capa gratuita. Un proyecto, región us-east-1, Postgres 17 | Base de datos con RLS (seguridad por filas) en todas las tablas, inicio de sesión (Auth) con confirmación de correo y MFA, y tiempo real (Realtime). Apoya RNF07, RNF12, RF48 a RF51 y A.5.15 a A.5.18 | OpEx | $0 |
| Infraestructura Cloud / Staging | **Vercel**, capa gratuita | Publica la web (producción desde la rama `develop`), crea una vista previa por cada rama que sirve de staging, y ejecuta la función `api/esp32/telemetria` que recibe los datos del ESP32. Aplica las cabeceras de seguridad y la política CSP de `vercel.json` (RF68). Apoya A.8.9 y A.8.31 | OpEx | $0 |
| Repositorio Git | **GitHub** (`mariajose920/sensor_pulso`) y Git en cada computador | Código y documentos. Una rama por requerimiento (`rfNN-...`) y todo entra a `develop` por pull request. Los hooks locales y GitHub Actions revisan el nombre de la rama y bloquean commits directos a `main` y `develop` (RF74). Apoya A.8.32 (gestión de cambios) | OpEx | $0 |
| Licenciamiento IDE / DevOps | Node.js 24, npm, Vite, Vue 3, Vue Router, supabase-js, vite-plugin-pwa y Arduino IDE 2.x con la librería SparkFun MAX3010x | Programar la web y cargar el firmware al ESP32. Es software libre o gratuito, no se pagan licencias | OpEx | $0 |
| Herramientas SAST / DAST | El escáner de secretos propio (`scripts/revisar-secretos.mjs`) que corre antes de cada commit, la compilación de la web en GitHub Actions, el script `verificar:despliegue` que revisa las cabeceras de seguridad del sitio publicado y los scripts de prueba del repositorio (`test-*`, `probar:pwa`, `probar:responsivo`) | Detectar claves escritas por error antes de subir código y comprobar que el sitio publicado cumple lo definido en `vercel.json`. Apoya RF69, RF68 y A.8.28 | OpEx | $0 |
| Gestor de secretos | Las claves de servidor (`SUPABASE_SECRET_KEY`, `CLAVE_CIFRADO_CAMPOS`) se definen como variables de entorno en Vercel; en el computador se usa `.env.local`, que git ignora. La clave publicable de Supabase es pública por diseño; la seguridad la da el RLS | Mantener las claves fuera del código fuente (RF69). Apoya A.5.17 y A.8.24 | OpEx | $0 |
| Hardware | **ESP32** (placa de desarrollo) con hasta **5 sensores MAX30102** | Medir pulso y SpO₂ y enviarlos por WiFi. Cada dispositivo tiene su propio token, guardado como hash SHA-256 y revocable por el administrador (RF54) | CapEx | $0 para el equipo (equipo facilitado, sin costo de adquisición registrado) |
| Equipos | Computador personal de cada integrante | Desarrollo, pruebas locales y carga del firmware | CapEx | $0 para el proyecto (equipos propios) |
| Red | WiFi donde se conecta el ESP32 e internet | Comunicación del ESP32 con Vercel y de los usuarios con la web | OpEx | $0 adicional (internet existente) |
| Tiempo del equipo | Plan de seis entregas más cierre, hasta el 18 de noviembre de 2026 | Desarrollar, probar y documentar cada requerimiento | OpEx | Horas de trabajo del equipo |

**Resumen de costos:** los servicios en la nube, el repositorio y las herramientas de desarrollo son OpEx y cuestan $0 porque se usan en plan gratuito. La inversión de capital (CapEx) es el hardware (ESP32 y sensores) y los computadores del equipo.

### 7.1.3 Brechas de recursos identificadas

Recursos que todavía no están cubiertos:

- **Un solo entorno.** Desarrollo, vistas previas y producción usan el mismo proyecto de Supabase, por lo que una prueba escribe en la base real. Está aceptado como riesgo en la documentación de despliegue (RNF11); falta un segundo proyecto para desarrollo (RF74, A.8.31).
- **Dependencias y copias de seguridad.** La revisión de dependencias vulnerables (RF70) y las copias de seguridad con prueba de restauración (RF71) están planificadas para la entrega 6 (16 de noviembre). No hay una herramienta que revise dependencias.
- **Secretos.** La rotación de claves (RF69) está planificada para la entrega 5 (12 de noviembre). El script del primer administrador (`scripts/seedAdmin.js`) tiene la contraseña escrita en el código, y es un punto pendiente de corregir.
- **Límites de la capa gratuita.** Falta comprobar que alcance para 100 estudiantes a la vez (RNF04 y RNF09); está planificado para la entrega 6.
- **Correo.** Los correos de confirmación salen por el servicio de Supabase Auth; el servicio de envío figura como pendiente por definir en los requerimientos.

---

## 7.2 Competencias y Detección de Necesidades de Capacitación (DNC)

**Propósito de esta sección:** que quienes desarrollan y operan la plataforma tengan los conocimientos de seguridad que su rol exige, y que se identifiquen y cierren las brechas que existen.

### 7.2.1 Matriz DNC del equipo de desarrollo

Las brechas se identificaron revisando el código, el plan de entregas y el estado de la primera entrega. Como son cuatro personas, una persona puede cumplir más de un rol.

| Rol | Quién lo cumple | Competencias requeridas | Brecha observada (control) | Acción para nivelar |
|---|---|---|---|---|
| Líder / Arquitecto de software | María José Vilches, que además se encarga de la estructura y la base de datos | Decidir la arquitectura (Vue, Supabase, Vercel, ESP32), separar entornos y exigir las reglas de seguridad al equipo | Un solo entorno para todo (RNF11, RF74; A.8.31) y rotación de claves sin definir (RF69; A.5.17) | Definir entre todos el entorno de desarrollo separado y repasar las buenas prácticas de despliegue de Vercel y Supabase |
| Desarrollador Backend | Cristóbal (roles, aulas), Adán (API y ESP32) y María José (base de datos) | RLS en Postgres, funciones SQL seguras, Supabase Auth, manejo de tokens y de secretos | La contraseña del primer admin está escrita en `seedAdmin.js` y `useAuth.js` la importa para un acceso directo de administrador (A.5.17). El rol también se lee de `user_metadata` como respaldo, aunque la base decide los permisos con la tabla `perfiles` y la RLS (A.8.3). Los datos de salud declarados (RF116) hoy se guardan solo convertidos a hexadecimal, sin cifrar de verdad (A.8.24) | Estudiar la documentación oficial de RLS y Auth de Supabase y revisar juntos cada migración antes de unirla a `develop` |
| Desarrollador Frontend | Cristóbal, Javiera y María José | Vue 3, validación de entradas, evitar XSS, manejo de sesión en el navegador y política CSP | En `useAuth.js`, la función `tienePermisoProfesor` no mira el permiso concreto; la restricción real depende de la RLS y no de la pantalla (A.8.3, A.8.28) | Repasar el OWASP Top 10 aplicado a Vue y probar cada formulario con datos inválidos |
| QA Security Tester | No hay una persona fija. Las pruebas del cierre del 17 de noviembre se reparten: Javiera verifica RNF07, RNF08 y RNF14, y María José revisa la RLS de todas las tablas | Probar roles y permisos, probar la API del ESP32, revisar cabeceras y secretos | Hay scripts de prueba para la API del ESP32, el token, los canales, la señal, el guardado y la PWA, pero ninguno para inicio de sesión, roles o permisos (A.8.29) | Escribir pruebas de inicio de sesión, roles y permisos tomando como modelo los scripts `test-*` que ya existen |

### 7.2.2 Roles de la plataforma y qué necesitan saber

Quienes usan el sistema también necesitan ciertas competencias para no comprometer datos de salud. Hay tres roles (RF97). Todo correo `@unach.cl` entra como profesor sin permisos, y el administrador le otorga los que corresponda (RF98): crear aulas y cursos, publicar en la galería, compartir preguntas al banco global, y editar rangos y contenidos.

| Rol | Qué puede hacer | Qué no puede | Qué necesita saber |
|---|---|---|---|
| Estudiante (usuario) | Medir, ver su historial, unirse a un aula con código, responder evaluaciones y publicar mediciones | Ver datos de salud de otras personas (solo ve lo publicado, que es anónimo), crear aulas, editar rangos | Aceptar el consentimiento, no compartir su cuenta ni el código del aula, y que lo publicado es anónimo pero lo ve todo el mundo |
| Profesor | Solo lo que el administrador le haya activado: crear aulas y cursos, publicar en la galería, compartir preguntas, y editar rangos y contenidos (los cambios globales son propuestas que aprueba el administrador). De sus estudiantes activos ve el nombre, las respuestas, la calificación, el nivel y las mediciones de las evaluaciones asignadas | Ver los datos de salud declarados (RF117), asignar roles o permisos, administrar dispositivos ESP32, ver la auditoría, ver aulas de otros profesores | Activar el MFA (obligatorio según RF49), saber qué datos puede ver y cuáles no, y cuidar el código de sus aulas |
| Administrador (puede ser también profesor) | Asignar roles y permisos, administrar los tokens de los ESP32, aprobar las propuestas de los profesores, editar rangos, contenidos y método de sincronización, ver todas las aulas y revisar la auditoría | Cambiar o borrar los registros de auditoría (RF63) | Activar el MFA, entregar el rol solo cuando corresponde (RF53) y revocar el token de un ESP32 comprometido |

Los permisos del profesor y del administrador son distintos aunque el profesor tenga activados los cinco permisos de RF98. En la base de datos (RLS) solo el administrador cambia roles y permisos, administra dispositivos, lee la auditoría, ve todas las aulas y aprueba los cambios globales. El profesor ve únicamente sus propias aulas. El administrador, en cambio, cuenta como si tuviera todos los permisos de profesor.

**Información de los estudiantes que ve cada rol y con qué condición:**

| Información del estudiante | Profesor | Administrador | Condición para verla |
|---|---|---|---|
| Nombre y correo institucional | Sí, de los estudiantes de sus aulas | Sí, de todas las cuentas | Profesor: ser el profesor del aula a la que el estudiante se unió o perteneció. Para crear un aula necesita el permiso «crear aulas» (RF98). Administrador: tener el rol de administrador |
| Respuestas de las evaluaciones | Sí | No | Evaluación de su aula y estudiante que sigue activo en ella (RF117) |
| Calificación y nivel de logro | Sí | No | Evaluación de su aula. Si el estudiante sale del aula, el profesor conserva la calificación y el nivel como registro académico (RF102) |
| Mediciones (señal, BPM y SpO₂) | Solo las de ejercicios aplicados de sus evaluaciones | Todas las mediciones de la plataforma | Profesor: estudiante activo en su aula y medición asociada a una evaluación asignada. Administrador: rol de administrador |
| Datos declarados del paciente (nombre, edad, sueño, cafeína, medicación, condición de salud y estrés) | No | No | Solo los ve el propio titular (RF116, RF117) |
| Registro de auditoría | No | Sí, solo lectura | Rol de administrador (RF63, RF64) |

El acceso del profesor y del administrador se valida en la base de datos (RLS) en cada consulta, y cuando se exige el MFA (RF49) también debe haberse iniciado la sesión con el segundo factor.

### 7.2.3 Reglas obligatorias de codificación segura (OWASP Top 10)

De las vulnerabilidades del OWASP Top 10 se eligieron las tres que más afectan a sensor_pulso por sus datos de salud, sus roles y sus claves. Todo el equipo debe cumplir estas reglas, y se revisan en cada pull request.

| Vulnerabilidad | Por qué importa en sensor_pulso | Reglas obligatorias |
|---|---|---|
| **Control de acceso roto** (Broken Access Control) | Hay tres roles y un profesor solo debe ver a los estudiantes de su aula (RF117) | 1) Toda tabla nueva lleva RLS activo y se revisa en cada migración (RNF12). 2) El rol y los permisos se deciden en la base de datos (`perfiles`, `permisos_profesor`), nunca en el navegador ni en `user_metadata`. 3) Las funciones `security definer` fijan el `search_path`. 4) Un usuario no puede cambiarse el rol a sí mismo; solo lo hace un administrador y queda en la auditoría (RF53, RF62). 5) Ocultar un botón en pantalla no cuenta como control de acceso |
| **Fuga de secretos** (fallas criptográficas y configuración insegura) | Hay una clave secreta de Supabase y una clave de cifrado de campos que nunca deben llegar al navegador | 1) Ninguna contraseña, token o clave se escribe en el código fuente. 2) `SUPABASE_SECRET_KEY` y `CLAVE_CIFRADO_CAMPOS` van solo en el servidor y nunca con prefijo `VITE_`. 3) `.env.local` no se sube a git y el escáner del pre-commit no se desactiva. 4) Los scripts leen contraseñas de variables de entorno. 5) Si un secreto llegó a git, se considera comprometido y se rota de inmediato. 6) El token de cada ESP32 se guarda solo como hash (RF54) |
| **Inyección y validación de entradas** (Injection) | Llegan datos de fuera: el ESP32 por WiFi, archivos CSV y formularios (RF65, RF66) | 1) Todo dato externo se valida en tamaño, formato y rango antes de usarlo. 2) Las consultas se hacen con supabase-js y parámetros, sin armar SQL concatenando texto. 3) No se inserta HTML con datos de usuarios. 4) Se mantiene la política CSP sin scripts en línea (RF68). 5) La recepción del ESP32 y el inicio de sesión tienen límite de peticiones (RF67) |

---

## 7.3 Concienciación y cultura de ciberhigiene

**Propósito de esta sección:** que el equipo y los usuarios de la plataforma conozcan los riesgos y las reglas de seguridad que les corresponden (control A.6.3, concienciación y formación).

### 7.3.1 Plan express de sensibilización

Los avisos y pantallas para usuarios son requerimientos del sistema que se entregan según el plan de entregas (consentimiento en la entrega 2, política de privacidad en la 4 y aviso de alojamiento en la 6). Los demás avisos siguen el mismo calendario de sus requerimientos.

| Público | Qué se les muestra o se les pide | Cuándo | Requerimiento |
|---|---|---|---|
| Usuarios (estudiantes y profesores) | **Consentimiento informado:** antes de medir deben leer y aceptar para qué se usan los datos, cuáles se recogen, quién los trata y por cuánto tiempo. Queda registrada la versión aceptada con fecha y hora, y se puede revocar | Antes de la primera medición | RF04, RF59, RF76, RF90 |
| Usuarios | **Aviso educativo:** la plataforma no es un dispositivo médico ni entrega diagnósticos, y los valores fuera de rango no son un diagnóstico | Al medir y al ver resultados | RF75, RF94, RNF14 |
| Usuarios | **Política de privacidad** en español, con el responsable del tratamiento y un contacto, y aviso de que los datos se alojan fuera de Chile (Supabase, us-east-1) | Visible en la plataforma | RF88, RF95 |
| Usuarios | **Antes de publicar** una medición se muestra una vista previa anonimizada y se pide una confirmación aparte | Al publicar | RF57, RF91 |
| Usuarios | **Buenas prácticas de cuenta:** contraseña robusta, confirmar el correo, aviso de bloqueo tras intentos fallidos y aviso antes de cerrar la sesión por inactividad | Al registrarse y al usar la cuenta | RF48, RF50, RF51 |
| Profesores y administradores | Activar el segundo factor (MFA), saber qué datos de sus estudiantes pueden ver y cuáles no, y cuidar el código del aula | Al recibir el rol | RF49, RF117, RF100 |
| Equipo de desarrollo | Repaso breve de las reglas de la sección 7.2.3, de las directrices de la sección 7.3.2 y de los hallazgos de seguridad abiertos | En cada reunión de entrega (seis entregas hasta el 18 de noviembre) | RF69, RF74 |

### 7.3.2 Directrices de protección de credenciales y tokens

- **Prohibido escribir contraseñas, claves API o tokens en el código fuente** (hardcoding), incluidos scripts, firmware, ejemplos y documentos. Los valores reales van en variables de entorno.
- Las claves de servidor se configuran como variables de entorno en Vercel y no se comparten por chat, correo ni capturas de pantalla.
- `.env.local` no se sube a git. En el repositorio solo está `.env.example` con los nombres de las variables y la clave publicable, que es pública por diseño.
- El escáner de secretos del pre-commit bloquea archivos `.env`, llaves privadas y claves reconocibles. No se salta con `--no-verify`, y GitHub Actions repite las validaciones en el servidor.
- El token de cada ESP32 es propio y revocable. En el firmware de prueba se usa un token de demostración; en un dispositivo real se usa el que entrega el panel de administración.
- Las cuentas de Supabase y Vercel usan MFA y no se comparten (RNF13).
- Si se sospecha que un secreto se expuso, se rota de inmediato y se informa según la sección 7.4.

### 7.3.3 Mecanismo contra ingeniería social y phishing

- **Usuarios:** solo se aceptan correos institucionales `@alu.unach.cl` y `@unach.cl`, y el correo se confirma con un enlace (RF96). Las instrucciones indican abrir la plataforma solo desde la dirección oficial publicada por el equipo, desconfiar de mensajes que pidan la contraseña o el código del aula, y recordar que el código del aula solo lo entrega su profesor (RF100).
- **Equipo de desarrollo:** antes de aceptar invitaciones a repositorios o paneles (GitHub, Supabase, Vercel), o de abrir enlaces que pidan iniciar sesión, se verifica el remitente y la dirección. Nunca se entregan credenciales ni claves por mensaje, aunque lo pida alguien que dice ser del equipo o de la universidad.
- En las vistas previas de Vercel solo se prueba con datos de prueba y no con datos de personas reales (riesgo ya registrado en RNF11).

---

## 7.4 Comunicación

**Propósito de esta sección:** que el equipo sepa qué comunicar, a quién, cuándo, por qué canal y quién lo hace cuando ocurre un incidente de seguridad (controles A.5.24 a A.5.26 y A.6.8).

### 7.4.1 Matriz de comunicación 5W1H

Los niveles de severidad (baja, media, alta y crítica) y los estados de un incidente (abierto, en análisis, contenido, resuelto y cerrado) son los mismos que usa la base de datos del proyecto en las tablas de incidentes y notificaciones de seguridad (RF72, RF73).

| Qué (What) | Por qué (Why) | A quién (Who) | Cuándo (When) | Canal (Where) | Responsable y cómo (How) |
|---|---|---|---|---|---|
| **Vulnerabilidad crítica en producción** (por ejemplo, un fallo en la RLS que deja ver datos de otros) | Proteger los datos de salud y limitar el daño | Equipo, líder y docente de la asignatura | De inmediato al detectarla; el aviso al docente el mismo día | Grupo del equipo y registro del incidente (RF73) | Quien la detecta avisa al líder; Cristóbal o María José corrigen la RLS según el área; el líder informa al docente y registra el incidente con su severidad |
| **Fallo en el flujo DevSecOps** (la compilación en GitHub Actions o un hook falla, o se intentó saltar una validación) | Evitar que código con errores o con secretos llegue a `develop` | Autor de la rama y equipo | El mismo día | Pull request en GitHub y grupo del equipo | El autor corrige su rama; María José revisa la configuración del repositorio y del despliegue |
| **Filtración de un secreto o credencial** (clave, token o contraseña publicada en git o compartida) | Un secreto expuesto puede dar acceso a la base de datos o al ESP32 | Líder del equipo, Adán y, si hay datos personales afectados, el docente | De inmediato | Mensaje directo al líder, y luego el grupo del equipo | Se rota la clave en Supabase o Vercel (María José) y se revoca el token si es de un ESP32 (Adán, desde el panel de administración); se registra el incidente |
| **Evento de seguridad en la plataforma** (intentos masivos de acceso, bloqueo de cuentas o token de ESP32 comprometido) | Detectar ataques a las cuentas o a los dispositivos | Administrador de la plataforma | Cuando ocurre | Notificación de seguridad en el panel de administración (RF72) | El administrador revisa el evento; si es grave abre un incidente (RF73) y revoca el token o bloquea la cuenta |
| **Brecha de datos personales o de salud** | La ley chilena de protección de datos y el requerimiento RF92 exigen avisar a los afectados y a la autoridad | Titulares afectados y autoridad competente, además del docente y la alta dirección de UNACH | Según el plazo legal que corresponda, después de confirmar la brecha | Correo institucional a los afectados; comunicación formal por intermedio del docente para UNACH | Javiera lleva el registro de la brecha (cantidad de afectados, datos comprometidos, medidas y fechas de aviso); el líder la comunica a UNACH |

### 7.4.2 Flujo de comunicación ante un incidente

1. **Detección:** cualquier integrante, el administrador o un usuario detecta el problema (por una alerta de la plataforma, un fallo del flujo o un reporte).
2. **Aviso interno:** se informa al líder del proyecto por mensaje directo y al grupo del equipo.
3. **Registro y clasificación:** se registra el incidente y se le asigna severidad y responsable.
4. **Contención y corrección:** el responsable del área aplica la solución (rotar claves, revocar tokens, corregir la RLS) y se avisa en el grupo cuando esté resuelto.
5. **Comunicación externa:** si la severidad es alta o crítica, o hay datos personales afectados, el líder informa al docente de la asignatura (Darío Sandoval), que es el enlace con la alta dirección de UNACH. Si hay una brecha de datos personales, además se avisa a los titulares y a la autoridad competente (RF92).
6. **Cierre:** se deja registrado qué pasó y qué se aprendió, y se corrige lo que originó el problema.

---

## 7.5 Información documentada

**Propósito de esta sección:** que los documentos y artefactos del proyecto estén identificados, versionados, aprobados y resguardados según el procedimiento PRC-001 de la UNACH.

### 7.5.1 Roles documentales (PRC-001)

| Rol PRC-001 | Responsable | Qué hace en sensor_pulso |
|---|---|---|
| Dueño del Proceso | María José Vilches | Es responsable de que la gestión documental del proyecto se cumpla |
| Gestor del Proceso | Cristóbal | Mantiene el procedimiento y el registro maestro, y vela por el orden de la carpeta `docs` del repositorio |
| Dueño del Documento | Cada integrante, según su área | Redacta y mantiene los documentos de su área (por ejemplo, Adán el firmware y Cristóbal lo de aulas y roles) |
| Revisor | Javiera, o el integrante que no sea el autor del documento | Revisa el documento en el pull request antes de unirlo a `develop` |
| Aprobador | María José Vilches | Aprueba la versión que se publica en `develop` |
| Custodio Documental | Adán | Resguarda los documentos en el repositorio de GitHub y su historial |

### 7.5.2 Ciclo de vida de la documentación (código y arquitectura)

| Etapa | Cómo se hace en el proyecto |
|---|---|
| Creación | El autor crea o modifica el documento en una rama del requerimiento (`rfNN-...`) con el código del documento en su encabezado |
| Revisión técnica | Un integrante distinto al autor revisa el cambio en el pull request; GitHub Actions comprueba el nombre de la rama y la compilación |
| Aprobación | El líder aprueba el pull request y se une a `develop`; la fecha de la unión es la fecha de aprobación |
| Versión | La versión se anota en el documento (1.0, 1.1, 2.0) y el historial de git guarda cada cambio con su autor y fecha |
| Distribución | La versión vigente está en el repositorio de GitHub (`docs`, `supabase`, `firmware`), al que accede el equipo. Los secretos no se distribuyen por git |
| Retiro | El documento obsoleto se marca como «Obsoleto» en el registro maestro y se reemplaza por la nueva versión. El historial de git conserva la versión anterior |

### 7.5.3 Estructura y formato estándar

**Encabezado (todas las páginas):**

| Logo UNACH | Sistema de Gestión de la Seguridad de la Información · Procedimiento de soporte y control de código | Código: PRC-SGSI-001 · Versión: 1.0 |
|---|---|---|
| Universidad Adventista de Chile | Proyecto: sensor_pulso | Página: X de Y |

**Pie de página:** clasificación de la información (Uso Interno, Confidencial o Restringido) y nombre del documento.

**Historial de cambios del documento:**

| Versión | Fecha | Autor | Descripción del cambio |
|---|---|---|---|
| 1.0 | 03-11-2026 | Cristóbal, Javiera, Adán y María José Vilches | Versión inicial del informe de la cláusula 7 |

### 7.5.4 Registro maestro de documentos (REG-001)

El código usa los prefijos del procedimiento: PRC (procedimiento), INS (instructivo), PLN (plan), INF (informe), REG (registro) y ART (artefacto técnico). La fecha de aprobación es la de la última versión unida en el repositorio.

| Código | Nombre del documento / artefacto | Ver. | Fecha de aprobación | Aprobador | Clasificación | Formato y ubicación |
|---|---|---|---|---|---|---|
| ART-SW-001 | Migraciones del esquema de base de datos con RLS | 1.0 | 27-10-2026 | Líder de proyecto | Confidencial | .sql · Git `supabase/migrations` |
| ART-SW-002 | Flujo de validación de cambios (GitHub Actions) y hooks | 1.0 | 27-10-2026 | Líder de proyecto | Uso Interno | .yml · Git `.github/workflows` y `.githooks` |
| INF-SW-001 | Estado de la entrega 1 | 1.0 | 29-10-2026 | Líder de proyecto | Uso Interno | .md · Git `docs/estado-entrega-1.md` |
| INS-SW-001 | Requerimientos del sistema (RF y RNF) | 3.0 | 26-10-2026 | Líder de proyecto | Uso Interno | .md · Git `docs/requerimientos.md` |
| INS-SW-002 | Instructivo de ramas y commits (RF74) | 1.0 | 27-10-2026 | Líder de proyecto | Uso Interno | .md · Git `docs/COMMITS.md` |
| INS-SW-003 | Diseño responsivo (RNF01) | 1.0 | 27-10-2026 | Líder de proyecto | Uso Interno | .md · Git `docs/RNF01-diseno-responsivo.md` |
| INS-SW-004 | Aplicación instalable PWA (RNF03) | 1.0 | 27-10-2026 | Líder de proyecto | Uso Interno | .md · Git `docs/RNF03-pwa.md` |
| INS-SW-005 | Guardado de mediciones e historial (RF30) | 1.0 | 02-11-2026 | Líder de proyecto | Uso Interno | .md · Git `docs/RF30-guardado-historial.md` |
| INS-SW-006 | Guía de la base de datos de Supabase | 1.0 | 31-10-2026 | Líder de proyecto | Confidencial | .md · Git `supabase/README.md` |
| INS-SW-007 | Instructivo del firmware del ESP32 (RF05, RF54) | 1.0 | 27-10-2026 | Líder de proyecto | Uso Interno | .md · Git `firmware/README.md` |
| PLN-SW-001 | Plan de entregas | 3.0 | 26-10-2026 | Líder de proyecto | Uso Interno | .md · Git `docs/plan-entregas.md` |
| PRC-SW-001 | Procedimiento de despliegue en Vercel y Supabase (RNF11) | 1.0 | 28-10-2026 | Líder de proyecto | Confidencial | .md · Git `docs/RNF11-despliegue.md` |
| REG-SW-001 | Registro de secretos y variables de entorno (solo los nombres; los valores no se versionan) | 1.0 | 27-10-2026 | Líder de proyecto | Restringido | Variables de entorno de Vercel; nombres en Git `.env.example` |
