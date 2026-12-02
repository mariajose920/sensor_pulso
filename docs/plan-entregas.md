# Plan de entregas – sensor_pulso (proyecto completo, v3)

**Entrega final:** miércoles 18 de noviembre de 2026
**Equipo:** Javiera, Adán, Cristóbal y María José
**Referencia:** los códigos RF y RNF son los de [requerimientos.md](requerimientos.md) (v3, numeración RF01 a RF118). Este plan cubre los 107 requerimientos funcionales vigentes (los RF77 a RF87, de menores y tutor, quedaron sin efecto) y los 15 no funcionales.

## Reglas del grupo
- Una rama por cada requerimiento funcional, con el nombre `rfNN-descripcion` (por ejemplo `rf05-recepcion-wifi`).
- Cada integrante trabaja solo en sus ramas; la unión a la rama principal se hace en cada reunión.
- No se sube nada a git sin preguntar antes.
- En cada reunión cada persona muestra lo que terminó. Lo que no esté listo pasa a la siguiente entrega y se avisa en el grupo.

## Áreas (propuesta, ajustable)

| Integrante | Área |
|---|---|
| Cristóbal | Gestión de usuarios y roles, aulas, cursos y asignación de evaluaciones; retos y ética |
| Javiera | Análisis de señal, alertas, comparación, consentimiento, privacidad, auditoría y derechos |
| Adán | ESP32, SpO₂, tiempo real, y seguridad de la infraestructura y de los datos de entrada |
| María José | Estructura web, base de datos, administración, aprendizaje, informes, galería, calificación de evaluaciones y despliegue |

## Calendario: seis entregas, cada tres o cuatro días

| Entrega | Reunión | Plazo de trabajo | Tema |
|---|---|---|---|
| 1 | Jueves 29 de octubre | 27 al 29 de octubre | Base del sistema |
| 2 | Lunes 2 de noviembre | 30 de octubre al 2 de noviembre | Medición, guardado y primeras aulas |
| 3 | Jueves 5 de noviembre | 3 al 5 de noviembre | Tiempo real completo, alertas y administración |
| 4 | Lunes 9 de noviembre | 6 al 9 de noviembre | Comparación, informes y evaluaciones |
| 5 | Jueves 12 de noviembre | 10 al 12 de noviembre | Publicación, galería y seguridad |
| 6 | Lunes 16 de noviembre | 13 al 16 de noviembre | Derechos, auditoría, educación y cumplimiento |
| Cierre | Martes 17 de noviembre | 17 de noviembre | Pruebas y ensayo |
| **Final** | **Miércoles 18 de noviembre** | | **Entrega** |

---

## Entrega 1: Base del sistema
**Reunión:** jueves 29 de octubre. **Plazo:** hasta el 29 de octubre.

| Responsable | Requerimientos | Qué se entrega |
|---|---|---|
| Cristóbal | RF01, RF02, RF96 | Identificación, registro e inicio de sesión (Supabase Auth) solo con correo institucional `@alu.unach.cl` y `@unach.cl` |
| Cristóbal | RF48, RF52, RF97 | Contraseñas robustas con verificación de correo, y roles de administrador, profesor y usuario (versión básica) |
| Cristóbal | RF44 | Primer administrador creado en código |
| Adán | RF05 | Firmware del ESP32 que envía datos de prueba por WiFi |
| Adán | RF54, RF12 | Token por dispositivo y vinculación del ESP32 y sus canales a cuentas |
| Javiera | RF17 | Detección de picos y cálculo de BPM, variabilidad y regularidad |
| Javiera | RF24, RF41 | Plantilla de pulso (PPG) normal en reposo y simulador de señal (versión base) |
| María José | RNF01, RNF03, RNF11 | Estructura web responsiva, instalable (PWA) y desplegada en Vercel |
| María José | RNF12 | Esquema de Supabase con RLS activo |
| María José | RF74 | Repositorio ordenado: ramas por requerimiento y entornos de desarrollo y producción |

## Entrega 2: Medición, guardado y primeras aulas
**Reunión:** lunes 2 de noviembre. **Plazo:** hasta el 2 de noviembre.

| Responsable | Requerimientos | Qué se entrega |
|---|---|---|
| Cristóbal | RF45, RF98 | Asignación de roles desde el panel y permisos personalizados por profesor |
| Cristóbal | RF99, RF101 | Creación de aulas con código único y cursos dentro del aula |
| Javiera | RF03 | Formulario de datos del paciente (nombre, edad, estrés y otros factores) |
| Javiera | RF04, RF59, RF76 | Pantalla de consentimiento expreso e informado, con versión y fecha registradas |
| Javiera | RF18 | Clasificación del ritmo (normal, taquicardia, bradicardia, irregular) |
| Adán | RF06, RF07 | Gráfica de la señal en tiempo real y valor de BPM |
| Adán | RF08, RF114 | Visualización de hasta 5 canales, cada uno con BPM y SpO₂ (MAX30102) |
| María José | RF30 | Guardado de mediciones e historial |
| María José | RF19 | Rangos de BPM y SpO₂ por actividad y edad (valores iniciales) |
| María José | RF15, RF16 | Indicador de calidad de señal y explicación de la causa |

## Entrega 3: Tiempo real completo, alertas y administración
**Reunión:** jueves 5 de noviembre. **Plazo:** hasta el 5 de noviembre.

| Responsable | Requerimientos | Qué se entrega |
|---|---|---|
| Cristóbal | RF50, RF51 | Bloqueo tras intentos fallidos y cierre de sesión por inactividad |
| Cristóbal | RF53 | Reglas de asignación del rol de administrador, con registro de cada cambio |
| Cristóbal | RF100 | Código del aula por invitación al correo y por ingreso manual; desactivar o regenerar el código |
| Javiera | RF13, RF14 | Modo guiado de medición y selección de actividad o contexto |
| Javiera | RF20, RF21 | Comparación con el rango y alerta visual, sonora y con registro |
| Adán | RF09, RF10, RF11 | Inicio y fin de la medición, y estado de la conexión |
| Adán | RF111 | Elección del canal (1 a 5) por cada estudiante desde su cuenta, y rondas de 5 |
| Adán | RF55 | Cifrado en tránsito entre ESP32, web y base de datos |
| María José | RF46 | Panel de administración (rangos, método de sincronización, contenidos y aprobación de propuestas de profesores) |
| María José | RF38, RF75 | Apartado de aprendizaje (estructura y primeras lecciones) y aviso educativo |
| María José | RF22, RF23 | Explicación de cómo se obtienen BPM y SpO₂ e interpretación de resultados |

## Entrega 4: Comparación, informes y evaluaciones
**Reunión:** lunes 9 de noviembre. **Plazo:** hasta el 9 de noviembre.

| Responsable | Requerimientos | Qué se entrega |
|---|---|---|
| Cristóbal | RF49 | MFA obligatorio para administradores y profesores, y opcional para usuarios |
| Cristóbal | RF102, RF103 | Eliminar uno o varios estudiantes del aula y página del aula |
| Cristóbal | RF104, RF105 | Asignar evaluaciones al aula, a un curso o a estudiantes; crear evaluaciones o usar precargadas |
| Javiera | RF25, RF26 | Ritmos precargados de patologías y arritmias (PPG con ECG de referencia) y comparación con mediciones guardadas o públicas |
| Javiera | RF116, RF117 | Cifrado de campos de salud y reglas de visibilidad del profesor |
| Adán | RF27, RF47 | Carga de señales por CSV, simuladas, de dataset o de referencia validada, y contraste con datasets públicos |
| Adán | RF65, RF66, RF67 | Validación de entradas y CSV, límites de archivo y límite de peticiones |
| María José | RF32 | Descarga de informe PDF, CSV y gráficos como imagen |
| María José | RF40 | Gráficos manipulables en el apartado de aprendizaje |
| María José | RF88, RF94 | Política de privacidad en español y aviso de que no es un dispositivo médico |
| María José | RF106 | Tipos de evaluación: preguntas o ejercicio aplicado (medir pulso, SpO₂ o comparar) |

## Entrega 5: Publicación, galería y seguridad
**Reunión:** jueves 12 de noviembre. **Plazo:** hasta el 12 de noviembre.

| Responsable | Requerimientos | Qué se entrega |
|---|---|---|
| Cristóbal | RF108, RF109 | Banco de preguntas (personal y compartido, selección al azar) y modos de aplicación en vivo o con ventana de fechas |
| Javiera | RF31, RF57, RF91 | Publicación de mediciones por usuarios y profesores, con anonimización y confirmación expresa |
| Javiera | RF62 | Registro de auditoría de acciones importantes |
| Javiera | RF28, RF29 | Sincronización de señales y análisis automático de la comparación |
| Adán | RF110, RF113 | Respuesta simultánea de hasta 100 estudiantes y panel en vivo del profesor |
| Adán | RF63 | Registros no editables ni borrables, con sello de tiempo |
| Adán | RF68, RF69 | Protección contra XSS, CSRF e inyección, cabeceras de seguridad y manejo de secretos |
| María José | RF107, RF112 | Calificación automática del ejercicio aplicado y niveles logrado, medianamente logrado y no logrado en tiempo real |
| María José | RF33, RF34, RF35 | Biblioteca de casos, galería pública con filtros y enlace para compartir |

## Entrega 6: Derechos, auditoría, educación y cumplimiento
**Reunión:** lunes 16 de noviembre. **Plazo:** hasta el 16 de noviembre.

| Responsable | Requerimientos | Qué se entrega |
|---|---|---|
| Cristóbal | RF42, RF39 | Retos y cuestionarios con insignias, y contenido de ingeniería aplicada |
| Cristóbal | RF43 | Modo docente: avance del aula (cubierto con las aulas y evaluaciones de la sección 1.17) |
| Cristóbal | RF93 | Evaluación de la necesidad de un comité de ética (documento) |
| Javiera | RF58, RF89, RF90 | Ver, exportar, corregir y eliminar datos; respuesta a derechos y revocación del consentimiento |
| Javiera | RF92 | Procedimiento de notificación de brechas |
| Javiera | RF36, RF37 | Panel de evolución personal y correlación con estrés o sueño |
| Javiera | RF118 | Verificación documentada del cifrado |
| Adán | RF70, RF71 | Revisión de dependencias antes de desplegar y copias de seguridad con prueba de restauración |
| Adán | RF72, RF73, RNF13, RNF15 | Alertas de seguridad al administrador, procedimiento de incidentes, MFA en Supabase y Vercel, y recuperación ante fallas |
| Adán | RNF04, RNF09 | Ajuste de latencia y pruebas de escalabilidad con 100 estudiantes |
| María José | RF64 | Panel para revisar los registros de auditoría |
| María José | RF56, RF60, RF61 | Clasificación de datos, retención y enmascaramiento de datos personales |
| María José | RF95 | Aviso sobre el alojamiento de datos fuera de Chile |
| María José | RF115 | Saturación de oxígeno medida en el apartado de aprendizaje |

## Cierre: pruebas y ensayo
**Fecha:** martes 17 de noviembre.

| Responsable | Tarea |
|---|---|
| Cristóbal | Probar de principio a fin registro, roles, aulas, códigos, cursos y evaluaciones |
| Javiera | Probar consentimiento y privacidad; validar los resultados del análisis contra datasets y corregir errores; verificar RNF07, RNF08 y RNF14 |
| Adán | Probar el ESP32 con 5 sensores, rondas de 5 y pérdida de conexión; verificar RNF10 |
| María José | Despliegue final, revisión de RLS en todas las tablas y verificación de RNF06; preparar la presentación |
| Todos | Pruebas en computador, tablet y celular con distintos navegadores (RNF02, RNF05); ensayo de la entrega |

## Entrega final: miércoles 18 de noviembre
Cada integrante presenta su parte. Se entrega la plataforma desplegada, el repositorio y los documentos.

---

## Cobertura
- Los 107 RF vigentes están en las entregas 1 a 6, cada uno con un responsable. Los RF77 a RF87 no se implementan.
- Los RNF01, RNF03, RNF04, RNF09, RNF11, RNF12, RNF13 y RNF15 tienen entrega propia. Los RNF02, RNF05, RNF06, RNF07, RNF08, RNF10 y RNF14 se verifican en el cierre.

## Riesgos
- Las entregas 4 a 6 llevan más requerimientos por persona, en especial Adán en la 5 y la 6. Si alguien se atrasa, avisar en el grupo el mismo día para repartir.
- La verificación del correo (RF48, entrega 1) y las invitaciones del aula (RF100, entrega 3) dependen de un servicio de envío de correos; definirlo antes de la entrega 1.
- Las evaluaciones (entregas 4 y 5) dependen de las aulas de Cristóbal y del análisis de Javiera; coordinar esas interfaces desde la entrega 3.
- El cifrado de campos (RF116 y RF117) debe quedar listo antes de publicar mediciones (entrega 5).
- RF93 y RF95 piden criterio legal: conviene consultar al docente o a un especialista antes de la entrega 6.
- Los puntos de la sección 3 de requerimientos.md siguen sin decidir y afectan a Adán (protocolo de envío del ESP32 y corte de WiFi) y a Javiera (fuente de los datasets).
