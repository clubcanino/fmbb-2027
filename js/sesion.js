// Sesión de la organización (enlace mágico por correo) y perfil. Solo lo usa administración.
import { cliente } from "./supabase.js";

export async function sesionActual() {
  const sb = await cliente();
  const { data } = await sb.auth.getSession();
  return data.session || null;
}

export async function enviarEnlace(correo) {
  const sb = await cliente();
  // Sin «#»: Supabase añade al volver su propio fragmento (#access_token=…); la app lo detecta y lleva a administración.
  const volverA = `${location.origin}${location.pathname}`;
  const { error } = await sb.auth.signInWithOtp({ email: correo, options: { emailRedirectTo: volverA } });
  if (error) throw error;
}

/** Entrada con el código de seis cifras del correo (vale aunque el correo se abra en otro aparato). */
export async function entrarConCodigo(correo, codigo) {
  const sb = await cliente();
  const { error } = await sb.auth.verifyOtp({ email: correo, token: codigo, type: "email" });
  if (error) throw error;
}

export async function salir() {
  const sb = await cliente();
  await sb.auth.signOut();
}

/** Perfil aceptado del usuario actual, o null. */
export async function miPerfil() {
  const sb = await cliente();
  const { data, error } = await sb.rpc("mi_perfil");
  if (error) throw error;
  return data && data.id ? data : null;
}

export async function rpc(nombre, params) {
  const sb = await cliente();
  const { data, error } = await sb.rpc(nombre, params);
  if (error) throw new Error(error.message || String(error));
  return data;
}

export function escucharSesion(fn) {
  cliente().then((sb) => sb.auth.onAuthStateChange((_evento, sesion) => fn(sesion)));
}
