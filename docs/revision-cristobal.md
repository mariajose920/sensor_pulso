# Revisión de gestión académica y usuarios

Alcance según el plan de entregas: identificación y roles (RF01–02, RF44–45, RF49–53, RF96–98), aulas y cursos (RF99–103), creación y asignación de evaluaciones (RF104–105), banco y modalidades (RF108–109), retos y avance docente (RF39, RF42–43). Se revisan también sus integraciones con tipos y calificación (RF106–107). RF48 (contraseñas robustas) queda fuera por indicación del responsable. RF93 es documental; no es una función ejecutable.

## Correcciones de esta revisión

- Usuarios, roles, permisos y auditoría consultan datos reales y propagan errores; una operación sin filas afectadas no se anuncia como guardada.
- El panel conserva el identificador del usuario antes de cerrar el formulario de cambio de rol. Una lectura fallida de permisos no deja guardar valores de otro profesor.
- La sesión inicial y los roles se resuelven con Auth y el perfil del servidor. El navegador no concede el rol por metadatos o por una copia local. Las demostraciones quedan limitadas a desarrollo. El fallo al cerrar otras sesiones se comunica.
- Evaluaciones y preguntas con identificadores reales no recurren a guardados locales cuando falta la sesión. La creación comprueba el guardado de claves; el borrado de preguntas confirma filas afectadas. No se edita ni se confirma eliminar una evaluación cuando no se pueden consultar sus intentos.
- Invitaciones requieren un JWT validado por el servidor, titularidad del aula o administración, MFA y código activo. El servidor usa el nombre del aula guardado. Los correos individuales y por lote incluyen autorización.
- Los retos descartan correcciones tardías al cambiar de lección o cerrar sesión, y verifican que la respuesta contenga la corrección completa.

## Verificación reproducible

```powershell
npm run test:cristobal
npm run build
```

La suite ejecuta 18 grupos aislados, incluyendo 25 casos de persistencia de aulas, 19 de usuarios/evaluaciones, 7 de sesión y roles, 450 intentos de retos e invitaciones con SMTP simulado. Las pruebas SQL son estáticas; no ejecutan las políticas en Supabase.

## Límites y comprobación en línea

- Estas pruebas no certifican Google OAuth, entrega real de Gmail, MFA con una aplicación autenticadora ni las políticas efectivamente desplegadas en Supabase.
- La creación y edición de evaluaciones realizan varias escrituras. Un fallo intermedio se comunica, pero no constituye una transacción única: pueden quedar datos incompletos que se deben revisar antes de asignar. La asignación de alumnos a cursos también informa cambios parciales. Para garantizar reversión total ante cualquier corte de conexión se requieren operaciones transaccionales en el servidor.
- Antes de publicar, probar con cuentas reales de administrador, profesor titular, otro profesor y estudiante: ingreso, MFA, cambio de rol/permisos, aula/curso/inscripción, invitación, evaluación por aula/curso/alumno y entrega con consulta de nota y avance. Recargar y repetir desde otro navegador para comprobar persistencia y aislamiento.
- El envío real necesita `nodemailer` instalado y la configuración SMTP del servidor. La prueba sustituye SMTP; no envía correos.
- No se modificaron las reglas de contraseñas ni el banco de práctica general. La revisión no implica que todos los módulos de otros integrantes estén certificados.
