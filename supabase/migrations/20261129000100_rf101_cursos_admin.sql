-- RF101: el administrador puede gestionar cursos en cualquier aula,
-- igual que permite la interfaz. El profesor conserva acceso solo a sus aulas.
-- Ejecutar esta migración en Supabase SQL Editor sobre la base existente.
begin;

-- El rol administrador no necesita además el rol profesor ni su permiso individual.
alter policy aulas_crear on public.aulas
  with check ((select public.es_admin())
              or (profesor_id = (select auth.uid())
                  and (select public.es_profesor())
                  and (select public.tiene_permiso('crear_aulas'))));

alter policy cursos_gestion on public.cursos
  using ((select public.es_profesor_del_aula(aula_id)) or (select public.es_admin()))
  with check ((select public.es_profesor_del_aula(aula_id)) or (select public.es_admin()));

alter policy curso_est_ver on public.curso_estudiantes
  using (usuario_id = (select auth.uid())
         or (select public.es_profesor_del_aula(aula_id))
         or (select public.es_admin()));

alter policy curso_est_gestion on public.curso_estudiantes
  using ((select public.es_profesor_del_aula(aula_id)) or (select public.es_admin()))
  with check ((select public.es_profesor_del_aula(aula_id)) or (select public.es_admin()));

alter policy invitaciones_profesor on public.invitaciones_aula
  using ((select public.es_profesor_del_aula(aula_id)) or (select public.es_admin()))
  with check ((select public.es_profesor_del_aula(aula_id)) or (select public.es_admin()));

commit;
