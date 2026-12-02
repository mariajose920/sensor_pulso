# SENSOR PULSO: análisis y guion de la presentación

> Presentación de unos 10–11 minutos más preguntas. Abre María José.
> Oradores según el área de cada uno en el README: **MJ** = María José (web, BD, aprendizaje, informes, despliegue) · **ADÁN** = ESP32, SpO₂, tiempo real, infraestructura · **JAVIERA** = señal, comparación, privacidad · **CRISTÓBAL** = roles, aulas, evaluaciones.

---

## 1. Diagnóstico de la presentación actual

| Requisito | Estado | Qué falta |
|---|---|---|
| Hablar de la aplicación | ✅ Parcial | Se explica, pero **no se muestra**: no hay capturas ni demo. |
| Vender el producto | ⚠️ Débil | Las diapos 7 y 8 repiten la 2. No hay gancho ni llamado a la acción ("instálalo"). |
| Por qué lo hicimos | ✅ Diapo 2 | Se dice el beneficio, pero no el **problema** (falta el dolor). |
| Para qué sirve | ✅ Diapo 3 | Bien, pero es una lista de texto. |
| GitHub (backend, frontend, orden) | ❌ No aparece | No hay ninguna diapo sobre el repositorio ni la arquitectura. |

**Errores que hay que corregir sí o sí:**
1. **Diapo 4:** dice literalmente "FOTO DEL SENSOR". Hay que poner la foto real del ESP32 con el MAX30102.
2. **Diapo 9:** quedó el texto de la plantilla, **"CAMPAÑA ESTRATÉGICA DE MÁRQUETING 01"**. Hay que borrarlo.
3. **Diapo 10:** frase y "@unsitiogenial" de la plantilla de Canva. Hay que eliminar la diapo o cambiarla por el QR de instalación.
4. Demasiado texto por diapo (las 5 y 6 tienen párrafos). En pantalla, máximo unas 6 palabras por bloque; el resto va en lo que se dice.
5. No se dice que es una **PWA instalable** ni que funciona con **hasta 5 sensores por WiFi**. Son los mejores argumentos de venta y no salen.
6. Falta el aviso de que **no es un dispositivo médico**. Seguro lo preguntan; mejor decirlo antes.

---

## 2. Nueva estructura (11 diapos), con lo que va en pantalla y las notas del orador

### Diapo 1: Portada con gancho · **MJ** · 45 s
**En pantalla:** SENSOR PULSO · *Tu pulso, en vivo, en el aula.* · logo UNACH · nombres. Agregar un ícono de onda de pulso animada (Canva: "heartbeat line").

**Notas (MJ):**
> "Antes de empezar, les pido algo: pongan dos dedos en su muñeca… ¿lo sienten? Ahora díganme: ¿cuántos latidos por minuto tienen? ¿Y cuánto oxígeno lleva su sangre en este momento?
> *(pausa)*
> No lo saben, y es normal. En clases aprendemos esto con un dibujo en un libro. Nosotros quisimos que se aprenda **viéndolo en vivo**. Somos Adán, Javiera, Cristóbal y yo, María José, y esto es **Sensor Pulso**."

---

### Diapo 2: El problema · **MJ** · 45 s
**En pantalla:** título *"Aprender fisiología con un libro… no late."* y tres íconos:
- 📖 Teoría sin práctica
- 💸 Equipos de laboratorio caros
- 📋 Docentes sin forma de ver el avance

**Notas (MJ):**
> "Detectamos tres problemas. Uno: el pulso y la saturación se estudian solo en teoría. Dos: los equipos para medirlos son caros y no hay uno por alumno. Tres: el profesor no tiene cómo ver quién entendió y quién no. Por eso hicimos Sensor Pulso."

---

### Diapo 3: La solución · **MJ** · 45 s
**En pantalla:** *"Mide. Comprende. Aprende."* y 4 tarjetas con ícono: **Medición · Aprendizaje · Gestión docente · Resultados**. Agregar una captura del dashboard de la app al lado.

**Notas (MJ):**
> "Sensor Pulso es una plataforma web educativa que junta en un solo lugar la medición real del pulso, un espacio para aprender, las herramientas del profesor y los resultados. Es de bajo costo y se usa desde el celular o el computador. Adán les va a mostrar cómo funciona por dentro."

---

### Diapo 4: Cómo funciona · **ADÁN** · 1 min
**En pantalla:** **foto real del sensor** (reemplaza "FOTO DEL SENSOR") y un flujo de 3 pasos con flechas:
`Dedo en el sensor → ESP32 (WiFi) → App en tiempo real`
Datos destacados: **BPM · SpO₂ · hasta 5 sensores a la vez**.

**Notas (ADÁN):**
> "El estudiante pone el dedo sobre este sensor, el MAX30102. Usa luz roja e infrarroja para detectar cómo cambia el flujo de sangre en cada latido. Un ESP32 lee esa señal y la manda por WiFi a la aplicación **en tiempo real**. Una sola placa puede manejar hasta cinco sensores, o sea, cinco estudiantes midiendo al mismo tiempo. Y cuesta una fracción de lo que vale un oxímetro de laboratorio. Mejor se los mostramos."

---

### Diapo 5: DEMO EN VIVO · **ADÁN + JAVIERA** · 1 min 30 s
**En pantalla:** solo *"Demo en vivo"* y un ícono de onda. Luego se cambia a la app.

**Notas:**
- **ADÁN:** "¿Algún voluntario?" *(se invita a alguien del público o al profesor; pone el dedo)*
- **JAVIERA:** "Esta es su señal **ahora mismo**. Cada pico es un latido. Arriba ven sus BPM y su SpO₂. Si mueve el dedo, la app avisa que la señal es mala y explica por qué. Y con un clic se guarda en el historial y se descarga el informe en PDF."

> ⚠️ **Plan B:** si falla el WiFi, abrir el **simulador** (no necesita sensor) y decir: "Justamente para esto existe el simulador: se puede practicar sin hardware". Así el problema se convierte en una ventaja.

---

### Diapo 6: Qué se aprende · **JAVIERA** · 1 min
**En pantalla:** 3 columnas, con una palabra y una captura cada una: **Comprender** (lecciones) · **Experimentar** (simulador con controles) · **Aplicar** (retos). Borrar los párrafos.

**Notas (JAVIERA):**
> "Medir no sirve de mucho si no se entiende lo que se mide. Primero el estudiante **comprende**: qué es el pulso, qué es la SpO₂ y cómo las calcula el sensor. Después **experimenta** con el simulador: cambia la frecuencia, el ruido y la amplitud, y ve cómo cambia la señal. Al final **aplica** lo aprendido con retos y cuestionarios, y compara su señal con casos de referencia."

---

### Diapo 7: Para el profesor · **CRISTÓBAL** · 1 min
**En pantalla:** 4 íconos: **Aulas · Evaluaciones · En vivo o programadas · Avance del grupo**. Agregar una captura del panel docente.

**Notas (CRISTÓBAL):**
> "Ahora, el profesor. Crea un aula y los estudiantes entran con un código. Asigna evaluaciones a todo el curso o a un alumno en particular. Las aplica en vivo en la clase o con fecha de inicio y cierre. Algunas se califican solas. Y en un panel ve el avance de todo el grupo, así sabe al tiro quién necesita ayuda."

---

### Diapo 8: Seguro y responsable · **JAVIERA** · 45 s
**En pantalla:** candado y 4 puntos: **Consentimiento · Acceso por rol · Datos protegidos · Auditoría**. Abajo, en letra chica: *"Herramienta educativa, no es un dispositivo médico."*

**Notas (JAVIERA):**
> "Trabajamos con datos de salud, así que la privacidad fue prioridad. Antes de medir se pide consentimiento. Cada persona ve solo lo que le corresponde según su rol. Los datos están protegidos en la base de datos, hay autenticación en dos pasos y cada acción queda registrada. Y lo decimos claramente: es una herramienta para aprender, no diagnostica."

---

### Diapo 9: Cómo está construido (GitHub) · **MJ** · 1 min
**En pantalla:** diagrama de arquitectura de 3 bloques y un QR al repositorio:

```
[ Frontend ]            [ Backend ]                 [ Hardware ]
Vue 3 + Vite + PWA  ⇄   Supabase (PostgreSQL,   ⇄   ESP32 + MAX30102
Vercel                  Auth, Realtime, RLS)        firmware
                        API serverless /api
```
Carpetas: Frontend en `src/`, `public/` · Backend en `api/`, `supabase/` · Hardware en `firmware/`. Ramas: una por requerimiento (RF) → `develop` → `main` (producción).

**Notas (MJ):**
> "Por dentro, el frontend está hecho en Vue 3 y se publica en Vercel. El backend usa Supabase, con base de datos PostgreSQL, autenticación y tiempo real, más una API propia. El firmware del ESP32 está en el mismo repositorio. En GitHub trabajamos con una rama por requerimiento que pasa a `develop` y después a `main`, y en `main` está el proyecto completo, con el frontend y el backend separados en sus carpetas. Todo queda revisado y trazable."

---

### Diapo 10: Instálalo hoy · **MJ** · 45 s
**En pantalla:** **QR grande** a la app y *"Instálala en 3 pasos"*: 1. Escanea · 2. "Agregar a pantalla de inicio" · 3. Crea tu cuenta. (Esta diapo reemplaza la de la frase de la plantilla.)

**Notas (MJ):**
> "Y lo mejor: no hay que descargar nada de una tienda. Escaneen este QR, toquen 'Agregar a pantalla de inicio' y ya la tienen instalada como cualquier app. Funciona en el celular, en el tablet y en el computador. Los invitamos a probarla ahora mismo."

---

### Diapo 11: Cierre · **CRISTÓBAL** (y todos) · 30 s
**En pantalla:** *"Sensor Pulso: la fisiología que se ve, se mide y se aprende."* · "¡Gracias! ¿Preguntas?" · nombres. **Borrar "CAMPAÑA ESTRATÉGICA DE MÁRQUETING 01".**

**Notas (CRISTÓBAL):**
> "Empezamos preguntándoles por su pulso y no lo sabían. Ahora ya saben cómo verlo, entenderlo y enseñarlo. Sensor Pulso: **aprender haciendo, enseñar con seguimiento.** Muchas gracias." *(Todos dicen a coro: "¿Preguntas?")*

**Tiempo total aproximado: 10 min 15 s.**

---

## 3. Preguntas probables y quién responde

| Pregunta | Responde | Respuesta corta |
|---|---|---|
| ¿Por qué lo hicieron? | MJ | Para unir teoría y práctica con equipos baratos y darle seguimiento al profesor. |
| ¿Es preciso? ¿Sirve para diagnosticar? | ADÁN | Es preciso para fines educativos. **No es un dispositivo médico** y no diagnostica. |
| ¿Qué pasa si no hay sensor? | JAVIERA | Se usa el simulador y los casos precargados. |
| ¿Cómo se protegen los datos? | JAVIERA | Consentimiento, acceso por rol (RLS), MFA, auditoría y retención de datos. |
| ¿Cómo se organiza el GitHub? | MJ | Una rama por requerimiento → `develop` → `main`; el frontend y el backend completos están en `main`, cada uno en su carpeta. |
| ¿Cuántos alumnos a la vez? | ADÁN | Hasta 5 sensores por ESP32, y se pueden usar varias placas. |
| ¿Cuánto cuesta? | ADÁN | Solo el hardware (ESP32 + sensor). La app es web y gratuita. |
| ¿Cómo lo usa un profesor? | CRISTÓBAL | Crea el aula, comparte el código y asigna evaluaciones. |

---

## 4. GitHub

El frontend (`src/`, `public/`) y el backend (`api/`, `supabase/`, `firmware/`) están completos en `main`. Se decidió no crear ramas aparte con esos nombres. Para que el repo se vea ordenado, conviene borrar las ramas que ya se fusionaron (hay unas 148 remotas).
