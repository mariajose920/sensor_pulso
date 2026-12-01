import { supabase } from './supabase.js'
import { PRIMER_ADMIN } from '../../scripts/seedAdmin.js'
import { registrarEventoAuditoria } from './auditoriaService.js'

const fallo = error => ({ success: false, error: error?.message || 'No se confirmó la operación en la base de datos.', data: [] })

export async function verificarOCrearPrimerAdmin() {
  // La cuenta inicial se provisiona en el servidor; esta función no crea usuarios.
  return { creado: false, mensaje: 'Administrador inicial configurado: ' + PRIMER_ADMIN.email }
}

export async function obtenerCuentas() {
  try {
    const { data, error } = await supabase.from('perfiles').select('id, correo, nombre, rol, es_admin, creado_en').order('creado_en', { ascending: false })
    return error ? fallo(error) : { success: true, data: data || [] }
  } catch (error) { return fallo(error) }
}

export async function actualizarRolCuenta({ id, nuevoRol, nuevoEsAdmin, actorEsAdmin }) {
  if (!actorEsAdmin) return fallo(new Error('Solo un administrador puede cambiar roles.'))
  if (!['usuario', 'profesor'].includes(nuevoRol) || typeof nuevoEsAdmin !== 'boolean') return fallo(new Error('Rol no válido.'))
  try {
    const lectura = await supabase.from('perfiles').select('*').eq('id', id).maybeSingle()
    if (lectura.error || !lectura.data) return fallo(lectura.error)
    // RLS y el trigger protegen la autorización, el último administrador y la auditoría.
    const { data, error } = await supabase.from('perfiles').update({ rol: nuevoRol, es_admin: nuevoEsAdmin }).eq('id', id).select().maybeSingle()
    return error || !data ? fallo(error) : { success: true, data }
  } catch (error) { return fallo(error) }
}

export async function obtenerHistorialCambiosRol() {
  try {
    const { data, error } = await supabase.from('auditoria').select('id, actor_id, accion, entidad_id, detalle, ocurrio_en').eq('accion', 'cambio_rol').order('ocurrio_en', { ascending: false })
    if (error) return fallo(error)
    return { success: true, data: (data || []).map(item => ({
      id: item.id, actor_id: item.actor_id,
      actor_nombre: item.detalle?.actor_nombre || 'Administrador', actor_correo: item.detalle?.actor_correo || '',
      usuario_id: item.entidad_id, usuario_nombre: item.detalle?.usuario_nombre || 'Usuario', usuario_correo: item.detalle?.usuario_correo || '',
      rol_antes: item.detalle?.rol_antes || 'usuario', rol_despues: item.detalle?.rol_despues || 'usuario',
      admin_antes: !!item.detalle?.admin_antes, admin_despues: !!item.detalle?.admin_despues, ocurrio_en: item.ocurrio_en
    })) }
  } catch (error) { return fallo(error) }
}

export const PERMISOS_DEFAULT = {
  crear_aulas: false, publicar_galeria: false, compartir_banco: false, editar_rangos: false, editar_contenidos: false
}

export async function obtenerPermisosProfesor(profesorId) {
  try {
    const { data, error } = await supabase.from('permisos_profesor').select('*').eq('profesor_id', profesorId).maybeSingle()
    if (error) return { ...fallo(error), data: { ...PERMISOS_DEFAULT }, consultado: false }
    return { success: true, data: data || { ...PERMISOS_DEFAULT, profesor_id: profesorId }, consultado: true }
  } catch (error) { return { ...fallo(error), data: { ...PERMISOS_DEFAULT }, consultado: false } }
}

export async function guardarPermisosProfesor(profesorId, permisos, otorgadoPorId) {
  try {
    const payload = { profesor_id: profesorId, otorgado_por: otorgadoPorId, actualizado_en: new Date().toISOString() }
    for (const permiso of Object.keys(PERMISOS_DEFAULT)) payload[permiso] = !!permisos[permiso]
    const { data, error } = await supabase.from('permisos_profesor').upsert(payload).select().maybeSingle()
    if (error || !data) return fallo(error)
    await registrarEventoAuditoria({ accion: 'cambio_permisos', entidad: 'permisos_profesor', entidadId: profesorId, detalle: payload })
    return { success: true, data }
  } catch (error) { return fallo(error) }
}
