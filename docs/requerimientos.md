# Requerimientos – sensor_pulso (borrador v3)

Plataforma web educativa, responsiva e instalable (PWA), para medir, visualizar, comparar e interpretar la frecuencia cardíaca con un ESP32 (hasta 5 sensores) conectado por WiFi.

## 1. Requerimientos funcionales

### 1.1 Usuarios y acceso
- **RF01** Identificar al usuario que realiza la medición.
- **RF02** Registro e inicio de sesión con correo y contraseña (Supabase Auth), solo con correo institucional (ver RF96). *(Cambia: antes sin contraseña.)*
- **RF03** Datos del paciente obligatorios: nombre, edad y nivel de estrés; además, otros factores que afecten la medición (sueño, cafeína, medicación, actividad previa, condición de salud).
- **RF04** Pantalla de consentimiento informado antes de medir.

### 1.2 Medición y tiempo real
- **RF05** Recibir los datos del ESP32 por WiFi. *(Cambia: antes USB/Serial.)*
- **RF06** Mostrar la señal en tiempo real.
- **RF07** Mostrar el valor de frecuencia (BPM).
- **RF08** Visualizar hasta 5 canales (5 sensores en un ESP32) a la vez; cada canal muestra BPM y saturación de oxígeno (SpO₂).
- **RF09** Iniciar una sesión de medición.
- **RF10** Finalizar la medición al perder la comunicación o desconectar el sensor.
- **RF11** Indicar el estado de conexión (activa, pérdida, finalizada).
- **RF12** Vincular cada ESP32 y sus canales a una cuenta: en cada sesión, cada canal (1 a 5) se asocia a la cuenta de un usuario o estudiante, que ve su señal desde su propio dispositivo (ver RF111).

### 1.3 Modo guiado de medición *(idea 3)*
- **RF13** Asistente paso a paso: consentimiento → datos del paciente → reposo de 1 minuto → medición → resultados.
- **RF14** Registrar la actividad o contexto (reposo, movimiento, etc.) y asociarlo a la medición.

### 1.4 Calidad de la señal *(idea 2)*
- **RF15** Indicador de calidad (buena, regular, mala) que detecte ruido, movimiento y saturación de la señal (recorte del sensor, distinta de la SpO₂).
- **RF16** Explicar la causa de una mala señal y sugerir repetir la medición.

### 1.5 Detección automática de patrones *(idea 4)*
- **RF17** Detectar picos y calcular BPM, variabilidad (HRV) y regularidad del ritmo.
- **RF18** Clasificar el ritmo (normal, taquicardia, bradicardia, irregular) y explicar el porqué.

### 1.6 Parámetros y alertas
- **RF19** El administrador (o el profesor con permiso, RF98) define rangos mínimo y máximo de BPM y de SpO₂; por defecto, por actividad y edad.
- **RF20** Comparar el valor con el rango e indicar si está dentro o fuera.
- **RF21** Alerta fuera de rango: visual, sonora y con registro en el historial.

### 1.7 Interpretación de resultados
- **RF22** Explicar cómo se obtiene el BPM: luz infrarroja (p. ej. 880 nm en el MAX30102) → intensidad reflejada → picos → intervalos → BPM. Explicar también cómo se obtiene la SpO₂: luz roja (p. ej. 660 nm) e infrarroja → absorción distinta de la hemoglobina con y sin oxígeno → razón entre ambas señales → porcentaje. *(El sensor entrega intensidad, no nanómetros; los nm son la longitud de onda de la luz.)*
- **RF23** Interpretación textual de cada resultado y posibles causas de variación.

### 1.8 Comparación
- **RF24** Comparar contra la plantilla de pulso (PPG) normal en reposo, mostrando ambas señales superpuestas. El ECG normal se muestra como referencia educativa, comparando BPM e intervalos, porque el sensor mide pulso por luz y no actividad eléctrica del corazón.
- **RF25** Comparar contra ritmos precargados de patologías y arritmias en versión PPG, con su ECG equivalente como referencia.
- **RF26** Comparar contra mediciones propias guardadas o públicas.
- **RF27** Comparar contra señales cargadas por CSV, simuladas, de un dataset público o de una señal de referencia validada.
- **RF28** Sincronizar las señales comparadas; el administrador elige el método.
- **RF29** Generar un análisis automático de la comparación y explicar a qué se debe la diferencia.

### 1.9 Guardado, publicación y descargas
- **RF30** Guardar mediciones en la cuenta (Supabase) y consultar el historial.
- **RF31** Solo usuarios y profesores con sesión (y, en el caso del profesor, con el permiso de RF98) pueden medir con el sensor y publicar mediciones. Una medición publicada es visible para todos, con o sin sesión, y siempre anonimizada (RF57).
- **RF32** Descargar informe en PDF, datos en CSV y gráficos como imagen.

### 1.10 Biblioteca de casos y galería pública *(idea 5)*
- **RF33** Casos precargados de patologías y arritmias.
- **RF34** Galería de mediciones públicas con filtros por actividad, edad y estado.
- **RF35** Compartir una medición pública mediante enlace.

### 1.11 Evolución personal *(idea 6)*
- **RF36** Panel de tendencia del BPM en reposo por días, comparado con el rango esperado por edad y actividad.
- **RF37** Correlacionar la tendencia con estrés o sueño registrados.

### 1.12 Aprendizaje y educación
- **RF38** Apartado de aprendizaje: fisiología del corazón, frecuencia cardíaca, funcionamiento y partes del sensor y del ESP32, cómo se obtienen los resultados y datos de salud involucrados. Incluye la saturación de oxígeno: qué es, cómo se mide y su valor medido (RF115).
- **RF39** Contenido sobre la ingeniería aplicada a la medición y análisis de señales.
- **RF40** Gráficos manipulables para ver cómo cambia la señal y por qué.
- **RF41** Simulador de señal interactivo: controles de BPM, ruido, amplitud y arritmia con la onda en vivo *(idea 1)*. También sirve para pruebas sin ESP32.
- **RF42** Retos y cuestionarios cortos tras cada lección, con insignias y progreso *(idea 7)*. Son práctica personal y distinta de las evaluaciones de aula (sección 1.17).
- **RF43** Modo docente para ver el avance de un grupo. *(v3: se cubre con las aulas, cursos y evaluaciones de la sección 1.17.)*

### 1.13 Administración
- **RF44** Perfil de administrador; el primer admin se crea en el código.
- **RF45** El admin asigna el rol a otras cuentas desde su panel. El admin puede ser también profesor.
- **RF46** El admin modifica los rangos, el método de sincronización y los contenidos precargados. Los profesores con permiso (RF98) proponen cambios y el admin los aprueba antes de que apliquen a toda la plataforma.

### 1.14 Calibración con datasets *(requisito del usuario)*
- **RF47** Contrastar las mediciones con repositorios o datasets públicos de mediciones precargadas (p. ej. PhysioNet, repositorios en GitHub) para mejorar la precisión de la evaluación.

### 1.15 Seguridad de la información (ISO/IEC 27001:2022, Anexo A)
Nota: ISO 27001 certifica un sistema de gestión (SGSI) de la organización, no un software. Estos requisitos cubren los controles técnicos que la plataforma debe aportar; las políticas y procesos organizativos van en la sección 3.

**Control de acceso (A.5.15–5.18, A.8.2–8.5)**
- **RF48** Contraseñas robustas (longitud mínima, sin contraseñas comunes) y verificación del correo al registrarse.
- **RF49** Autenticación de dos factores (MFA) obligatoria para administradores y profesores, y opcional para usuarios.
- **RF50** Bloqueo temporal de la cuenta tras varios intentos fallidos y recuperación segura de contraseña.
- **RF51** Cierre automático de sesión por inactividad y opción de cerrar sesiones activas.
- **RF52** Control de acceso por roles (usuario/estudiante, profesor, administrador) con mínimo privilegio; ver RF97.
- **RF53** El rol de administrador solo se asigna por otro administrador y cada cambio de rol se registra.
- **RF54** Autenticación del ESP32: cada dispositivo tiene un token propio, revocable por el administrador.

**Protección de datos (A.5.34, A.8.10–8.12, A.8.24)**
- **RF55** Cifrado en tránsito (HTTPS/TLS) en la web y en la comunicación del ESP32, y cifrado en reposo en la base de datos. Además, cifrado de campos de salud (RF116).
- **RF56** Clasificación de los datos (públicos, privados, sensibles de salud) con tratamiento distinto para cada tipo.
- **RF57** Al publicar una medición, se anonimizan nombre y datos identificativos; el usuario ve una vista previa antes de confirmar.
- **RF58** Derechos del titular: consultar, exportar, corregir y eliminar sus datos y revocar el consentimiento.
- **RF59** Registro de la versión del consentimiento aceptado, con fecha y hora.
- **RF60** Política de retención: borrado o anonimización automática de datos tras un periodo definido.
- **RF61** Enmascaramiento de datos personales en pantallas e informes donde no sean necesarios.

**Registro y trazabilidad (A.8.15–8.17)**
- **RF62** Registro de auditoría de inicios de sesión, cambios de rol, cambios de rangos, descargas, publicaciones y eliminaciones.
- **RF63** Los registros no son editables ni borrables por usuarios ni administradores, y llevan sello de tiempo sincronizado.
- **RF64** Panel para que el administrador revise los registros y filtre eventos sospechosos.

**Seguridad de la aplicación (A.8.25–8.29, A.8.26)**
- **RF65** Validación y sanitización de todos los datos de entrada, incluidos los CSV cargados y los datos del ESP32 (tamaño, formato y rango).
- **RF66** Límite de tamaño y tipo de archivo en cargas, con análisis de contenido peligroso.
- **RF67** Limitación de peticiones (rate limiting) en el login, la API y la recepción del ESP32.
- **RF68** Protección contra ataques web comunes (inyección, XSS, CSRF) y cabeceras de seguridad HTTP.
- **RF69** Gestión de secretos: claves y tokens fuera del código fuente, en variables de entorno, con rotación.
- **RF70** Revisión de dependencias vulnerables antes de cada despliegue.

**Continuidad, incidentes y cambios (A.5.24–5.30, A.8.13–8.14, A.8.32)**
- **RF71** Copias de seguridad automáticas de la base de datos y prueba periódica de restauración.
- **RF72** Notificación al administrador ante eventos de seguridad (intentos masivos, token de ESP32 comprometido).
- **RF73** Procedimiento para registrar y atender incidentes de seguridad.
- **RF74** Gestión de cambios: separación de entornos (desarrollo y producción) y control de versiones; una rama por cada cambio.
- **RF75** Aviso claro al usuario de que la plataforma es educativa y no sustituye un diagnóstico médico.

### 1.16 Cumplimiento normativo en Chile
Marco de referencia (confirmar vigencia y alcance con asesoría legal): Ley 19.628 sobre protección de la vida privada, su modificación por la Ley 21.719 (nueva ley de protección de datos personales, con Agencia de Protección de Datos Personales), Ley 20.120 sobre investigación científica en seres humanos, Ley 21.459 sobre delitos informáticos y Ley 21.663 marco de ciberseguridad. Los datos de salud se consideran datos sensibles.

- **RF76** El consentimiento es expreso, previo, informado y específico; indica finalidad, datos recogidos, quién los trata y plazo de conservación.
- **RF77** ~~Verificación de edad: si el titular es menor de 14 años, el consentimiento lo da su representante legal; para 14 a 17 años se aplican reglas especiales para datos de salud.~~ *(Sin efecto en v3: solo correo institucional.)*
- **RF78** ~~El público incluye menores de edad: el registro pide la fecha de nacimiento y, si el titular es menor, exige antes de medir el consentimiento de su madre, padre o tutor, con su nombre, correo y fecha.~~ *(Sin efecto en v3: solo correo institucional.)*
- **RF79** ~~Verificación del tutor por formulario enviado a su correo: el sistema envía un enlace único y con vencimiento; el tutor lo abre, lee el consentimiento, acepta y confirma su identidad con nombre y correo. Hasta que confirme, la cuenta del menor no puede medir.~~ *(Sin efecto en v3: solo correo institucional.)*
- **RF80** ~~El enlace al tutor vence a los 7 días; la cuenta del menor sin confirmar se elimina a los 30 días.~~ *(Sin efecto en v3: solo correo institucional.)*
- **RF81** ~~El enlace de verificación es de un solo uso y se invalida al aceptarse, vencer o revocarse; se registran fecha, hora y dirección de quien lo acepta como evidencia.~~ *(Sin efecto en v3: solo correo institucional.)*
- **RF82** ~~Si el tutor no responde en el plazo definido, la cuenta del menor se elimina automáticamente junto con sus datos; el tutor puede reenviar el enlace antes de ese plazo.~~ *(Sin efecto en v3: solo correo institucional.)*
- **RF83** ~~Cuenta de menor con acceso restringido: sin galería pública, sin publicar mediciones y sin mostrar datos personales a otros usuarios.~~ *(Sin efecto en v3: solo correo institucional.)*
- **RF84** ~~El docente solo ve el avance y las mediciones de los estudiantes de su grupo, con la autorización registrada del tutor o del establecimiento.~~ *(Sin efecto en v3: solo correo institucional.)*
- **RF85** ~~El tutor puede consultar, descargar y eliminar los datos del menor, y revocar su consentimiento.~~ *(Sin efecto en v3: solo correo institucional.)*
- **RF86** ~~Lenguaje y contenido educativo adecuado a la edad; alertas fuera de rango en menores con mensaje prudente que recomienda consultar a un adulto o profesional, sin términos alarmistas.~~ *(Sin efecto en v3: solo correo institucional.)*
- **RF87** ~~Al cumplir 14 y al cumplir 18 años, la cuenta pide renovar el consentimiento al propio titular.~~ *(Sin efecto en v3: solo correo institucional.)*
- **RF88** Política de privacidad visible en español, con el responsable del tratamiento y un canal de contacto.
- **RF89** Ejercicio de los derechos de acceso, rectificación, supresión, oposición y portabilidad, con respuesta dentro del plazo legal.
- **RF90** Revocación del consentimiento en cualquier momento, con efecto sobre las mediciones publicadas.
- **RF91** Ninguna medición se publica sin una confirmación adicional y explícita del titular.
- **RF92** Notificación de brechas de seguridad a los afectados y a la autoridad competente según corresponda.
- **RF93** Evaluación de si el proyecto requiere aprobación de un comité de ética (Ley 20.120), por tratarse de mediciones en personas.
- **RF94** Aviso de que la plataforma no es un dispositivo médico certificado ni entrega diagnósticos.
- **RF95** Almacenamiento y transferencias: informar si los datos se alojan fuera de Chile (Supabase usa us-east-1) y su base legal.

### 1.17 Aulas, cursos y evaluaciones *(v3)*

**Acceso y roles**
- **RF96** Solo se aceptan correos institucionales de la Universidad Adventista de Chile: `nombreapellido@alu.unach.cl` (estudiante) y `nombreapellido@unach.cl` (profesor). Se valida el dominio y el correo se confirma con un enlace. El rol inicial sale del dominio: todo `@alu.unach.cl` entra como usuario y todo `@unach.cl` entra como profesor, sin permisos hasta que el administrador los otorgue (RF98).
- **RF97** Roles: administrador (puede ser también profesor), profesor y usuario. Un usuario pasa a ser estudiante de un aula al unirse con el código del profesor.
- **RF98** El administrador asigna permisos personalizados a cada profesor: crear aulas y cursos, publicar en la galería, compartir preguntas al banco global y editar rangos y contenidos.

**Aulas y cursos**
- **RF99** El profesor con permiso crea aulas; cada aula tiene un código único. El apartado de aulas lista las aulas asignadas por el profesor.
- **RF100** El estudiante recibe el código de dos formas: invitación al correo del estudiante y código compartido por el profesor para ingresarlo en su cuenta. El profesor puede desactivar o regenerar el código.
- **RF101** Dentro del aula, el profesor agrupa estudiantes en cursos.
- **RF102** El profesor puede eliminar del aula a uno o varios estudiantes a la vez, con confirmación previa. El estudiante deja de ver el aula y sus evaluaciones; su cuenta y sus mediciones personales no se borran. El profesor conserva su calificación y nivel como registro académico, pero pierde el acceso a sus mediciones y respuestas detalladas. Queda registro en la auditoría (RF62) y el estudiante puede volver a unirse solo con un código vigente.
- **RF103** Cada aula tiene su página, con estudiantes, cursos y evaluaciones.

**Evaluaciones**
- **RF104** El profesor asigna una evaluación a todo el aula, a un curso o a estudiantes concretos.
- **RF105** El profesor crea la evaluación o usa una precargada.
- **RF106** Tipos de evaluación: preguntas o ejercicio aplicado (medir pulso, medir SpO₂ o comparar señales).
- **RF107** El ejercicio aplicado se califica de forma automática con un criterio definido por el profesor (por ejemplo, BPM dentro de un rango o similitud mínima con una señal de referencia).
- **RF108** Toda pregunta nueva creada en una evaluación se agrega al banco de preguntas del profesor, que puede marcarla como compartida. Las evaluaciones siguientes pueden armarse con preguntas elegidas al azar del banco.
- **RF109** Modos de aplicación, a elección del profesor: en vivo (botón de inicio y tiempo límite) o ventana de fechas.
- **RF110** Todos los estudiantes asignados pueden responder al mismo tiempo, hasta 100 por aula. En los ejercicios con sensor, la medición simultánea llega a 5 estudiantes por ESP32; con más estudiantes se hacen rondas de 5 (RF111). Quien no esté midiendo en ese momento puede resolver con simulador, CSV o señal de referencia (RF27, RF41).
- **RF111** En una sesión con sensor, cada estudiante elige un canal libre del ESP32 (1 a 5) desde su cuenta y ve su propia señal; el profesor puede corregir la asignación, liberar canales y abrir la siguiente ronda de 5.

**Resultados**
- **RF112** El resultado se muestra en tiempo real con tres niveles: logrado, medianamente logrado y no logrado. Se calcula por porcentaje con umbrales editables por evaluación; valores por defecto: 70 % o más logrado, 40 a 69 % medianamente logrado, menos de 40 % no logrado.
- **RF113** El profesor ve un panel en vivo con quién respondió y el nivel de cada estudiante; cada estudiante ve su propio resultado.

**Saturación de oxígeno**
- **RF114** Medir la SpO₂ con un sensor tipo MAX30102, hasta 5 canales, y mostrarla junto al BPM.
- **RF115** El apartado de aprendizaje muestra la saturación de oxígeno medida.

**Cifrado**
- **RF116** Cifrado adicional solo de los datos personales y de salud declarados (condición de salud, medicación, sueño, cafeína, nivel de estrés y otros factores del RF03), con claves gestionadas fuera del código y con rotación. Se descifran únicamente en el servidor, para el titular. No se cifran por campo las mediciones (BPM, SpO₂, señal), la calificación ni el nivel logrado, que quedan protegidos por TLS, cifrado en reposo y RLS (RF55, RNF12); así el panel en vivo, las estadísticas y las comparaciones siguen funcionando.
- **RF117** Visibilidad del profesor: ve de cada estudiante de su aula solo el nombre, las respuestas, la calificación, el nivel y las mediciones de las evaluaciones asignadas. Nunca ve los datos declarados cifrados del RF116. Las estadísticas del panel se calculan sobre datos no cifrados o agregados, sin identificar a la persona. Al eliminar a un estudiante del aula (RF102), el profesor pierde ese acceso.
- **RF118** Verificación documentada del cifrado: TLS en web y ESP32, cifrado en reposo, cifrado de campos y manejo de claves, antes de cada entrega.

## 2. Requerimientos no funcionales
- **RNF01** Responsiva: computador, tablet y móvil.
- **RNF02** Funciona en cualquier navegador, sin depender de Web Serial.
- **RNF03** Instalable en el celular (PWA).
- **RNF04** Tiempo real con latencia baja, incluso con hasta 100 estudiantes respondiendo a la vez en un aula.
- **RNF05** Interfaz clara, visual e intuitiva.
- **RNF06** Disponible durante las sesiones de medición.
- **RNF07** Seguridad: reglas de acceso por fila (RLS) para que cada usuario vea solo lo suyo y lo público; funciones de admin limitadas a su rol.
- **RNF08** Protección de datos de salud y respeto del consentimiento; las mediciones públicas no exponen datos personales.
- **RNF09** Escalable en número de sensores y de estudiantes simultáneos por aula (hasta 100).
- **RNF10** Compatible con los ESP32 y sensores del proyecto, incluido el MAX30102 para pulso y SpO₂.
- **RNF11** Desplegable en Vercel, con base de datos en Supabase.

**RNF adicionales de seguridad**
- **RNF12** Las reglas de acceso por fila (RLS) están activas en todas las tablas y se revisan en cada migración.
- **RNF13** Las credenciales de administración de Supabase y Vercel usan MFA y no se comparten.
- **RNF14** Las mediciones fuera de rango se tratan como información de salud sensible, nunca como diagnóstico.
- **RNF15** Tiempo máximo de recuperación tras una falla y copias de seguridad en una ubicación distinta.

## 3. Pendientes por definir

### 3.1 Controles organizativos de ISO 27001 (fuera del software)
- Alcance del SGSI, política de seguridad y evaluación de riesgos.
- Declaración de aplicabilidad (qué controles del Anexo A aplican y cuáles no).
- Responsables de seguridad y de protección de datos.
- Plan de respuesta a incidentes y de continuidad.
- Acuerdos con proveedores (Supabase y Vercel) y revisión de sus certificaciones.
- Capacitación del equipo y revisión interna periódica.
- Revisión legal de la normativa chilena (sección 1.16), incluida la fecha de entrada en vigencia plena de la Ley 21.719.
- Autorización de ética para mediciones en personas.
- Decidir si se mantiene el alojamiento en us-east-1 o se busca una región más cercana.
- Servicio de envío de correos (por ejemplo el de Supabase Auth u otro proveedor).
- Procedimiento para correos institucionales con otro formato (homónimos) y para profesores externos.
- Valores de referencia de SpO₂ por actividad y edad, y su calibración con el MAX30102.
- Quién revisa las preguntas compartidas del banco global.

### 3.2 Pendientes técnicos
- Protocolo de envío en tiempo real del ESP32 (WiFi directo a Supabase Realtime, WebSocket o MQTT).
- Qué hacer si se corta el WiFi a mitad de medición (descartar o guardar lo medido).
- Fuente concreta del dataset público y de las señales de patología.
- Qué datos del paciente se ocultan al publicar una medición.
- Formato y estructura del CSV de entrada y de salida.

## 4. Decisiones tomadas en el análisis

| Tema | Decisión |
|---|---|
| Conexión del ESP32 | Solo WiFi. USB/Serial descartado. |
| Sensores | Un ESP32 con 5 sensores (5 canales). |
| Navegadores | Cualquiera; el móvil también usa el ESP32 por WiFi. |
| Medición con cámara y flash del móvil | Descartada. |
| App móvil | La web se instala como PWA y se conecta al sensor por WiFi. |
| Referencia validada | Dataset público y archivo cargado. |
| Historial | Se guarda en Supabase, se puede revisar y descargar. |
| Descargas | Informe PDF, CSV y gráficos como imagen. |
| Login | Todos con correo y contraseña (Supabase Auth). |
| Administrador | El primer admin se crea en código; luego asigna el rol a otras cuentas desde su panel. |
| Rangos mín/máx | Los define el admin; por defecto, por actividad y edad. Los profesores proponen y el admin aprueba. |
| Señal del sensor | MAX30102 mide pulso por luz (PPG). Las plantillas son PPG; el ECG es solo referencia educativa (RF24–RF25). |
| Canales en el aula | Un ESP32 con 5 canales; cada estudiante elige su canal y se hacen rondas de 5 (RF111). |
| Rol por dominio | `@unach.cl` entra como profesor sin permisos; `@alu.unach.cl` como usuario (RF96). |
| MFA | Obligatorio para administradores y profesores (RF49). |
| Alerta fuera de rango | Visual, sonora y registro en el historial. |
| Consentimiento | Pantalla de consentimiento en la plataforma. |
| "Recursivo" | Se interpretó como responsivo. |
| País y normativa | Chile (Ley 19.628 y Ley 21.719, entre otras; sección 1.16). |
| Público | Solo correos institucionales UNACH (RF96). Se eliminan menores y tutor. |
| Verificación del tutor | Sin efecto en v3 (RF79–RF82). |
| Plazos del tutor | Sin efecto en v3. |
| Roles | Admin (puede ser profesor), profesor con permisos personalizados y usuario que pasa a estudiante con el código del aula (RF97–RF98). |
| Aulas | El aula contiene cursos; código por correo y por ingreso manual; el profesor puede eliminar estudiantes (RF99–RF103). |
| Evaluaciones | Preguntas o ejercicio aplicado, corrección automática, niveles por % con umbrales editables, modo en vivo o ventana (RF104–RF113). |
| Publicación | Usuarios y profesores publican; visible para todos, con o sin sesión, anonimizada. |
| SpO₂ | MAX30102, hasta 5 canales (RF114–RF115). |
| Cifrado | Tránsito, reposo y campos de salud (RF116–RF118). |
| Nanómetros a BPM | Los nm son la longitud de onda de la luz; el sensor entrega intensidad. Se explica la cadena luz, intensidad, picos, intervalos y BPM (RF22). |
| Ideas de software aceptadas | Las 7: simulador, calidad de señal, modo guiado, detector de patrones, biblioteca y galería, evolución personal, retos educativos. |

## 5. Reglas de trabajo del proyecto
- No se sube nada a git (commit o push) sin preguntar antes; la pregunta debe ser breve.
- Todas las respuestas del asistente son en español.
- Una rama por cada requerimiento.
- Repositorio: https://github.com/mariajose920/sensor_pulso.git

## 6. Infraestructura verificada
Revisado el 26 de octubre de 2026.
- **Supabase:** conectado. Proyecto "mariajose920's Project" (`ohdgfdbmnrwndffhtqdg`, región us-east-1, Postgres 17), activo y sano, creado el 5 de octubre de 2026. Sigue siendo el único proyecto de la cuenta; falta confirmar que sea el de sensor_pulso.
- **Vercel:** conectado. Existe el proyecto `sensor_pulso` (`prj_U3GzDcZLKfM8ZhE8Cu9W0rrvRImJ`) en la cuenta.
- **Repositorio:** clonado localmente en `sensor_pulso`. Contiene `README.md`, `docs/requerimientos.md` y `docs/plan-entregas.md`; los cambios de la v3 de los requerimientos están solo en el disco, sin subir a git.
- **Pendiente de verificar:** que Supabase use el esquema con RLS activo en todas las tablas (RNF12) y que Vercel esté enlazado al repositorio; aún no hay código de la plataforma.

## 7. Cambios respecto a la lista original
- **RF02:** de "sin contraseña" a correo y contraseña.
- **RF03:** los datos del paciente pasan de opcionales a obligatorios.
- **RF05:** de sensor genérico a ESP32 por WiFi.
- **RF08:** hasta 5 canales de un mismo ESP32.
- **RF19:** los rangos son por actividad y edad.
- **RF21:** la alerta incluye sonido y registro.
- **RF44–RF46:** el administrador se crea en código y asigna roles.
- **Nuevos:** consentimiento, historial, publicación, descargas, comparaciones múltiples, aprendizaje interactivo, PWA, seguridad por filas (RLS) y las 7 ideas de software.

### Cambios de la v3
- **RF02, RF96:** solo correos institucionales `@alu.unach.cl` y `@unach.cl`; el rol inicial sale del dominio.
- **RF77–RF87:** requisitos de menores y tutor, sin efecto.
- **RF97–RF98, RF49:** roles administrador, profesor y usuario; permisos personalizados por profesor y MFA obligatorio para profesores.
- **RF99–RF113:** aulas, cursos, eliminación de estudiantes, evaluaciones, bancos de preguntas, niveles de logro y panel en vivo.
- **RF12, RF110, RF111:** canales del ESP32 asignados a cuentas, con rondas de 5 estudiantes.
- **RF08, RF19, RF22, RF114–RF115:** SpO₂ con MAX30102 y su visualización en aprendizaje.
- **RF24–RF25:** comparación con plantillas PPG; el ECG queda como referencia.
- **RF31, RF46:** publicación por usuarios y profesores, visible sin sesión; los cambios globales de profesores requieren aprobación del admin.
- **RF55, RF116–RF118:** cifrado de campos declarados, visibilidad del profesor y verificación.
- **RNF04, RNF09, RNF10:** hasta 100 estudiantes por aula y compatibilidad con MAX30102.

### Correspondencia de numeración (v2 → v3)
Solo cambian los RF listados; los demás conservan su número. Se ordenó la numeración según su aparición en el documento, y los RNF12–RNF15 pasaron a la sección 2.

RF86→RF78, RF92→RF79, RF95→RF80, RF93→RF81, RF94→RF82, RF87→RF83, RF88→RF84, RF89→RF85, RF90→RF86, RF91→RF87, RF78→RF88, RF79→RF89, RF80→RF90, RF81→RF91, RF82→RF92, RF83→RF93, RF84→RF94, RF85→RF95, RF116→RF102, RF111→RF103, RF102→RF104, RF103→RF105, RF104→RF106, RF105→RF107, RF106→RF108, RF107→RF109, RF108→RF110, RF118→RF111, RF109→RF112, RF110→RF113, RF112→RF114, RF113→RF115, RF114→RF116, RF115→RF118. RF117 y los RF96–RF101 no cambian.
