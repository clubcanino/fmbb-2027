// Acceso a Supabase. El público lee el campeonato por el RPC datos_campeonato con un GET simple (sin librería);
// la librería supabase-js (vendor/supabase.umd.js) se carga solo en administración, para entrar y escribir.
import * as CONFIG from "./config.js";

export function urlDatos(config = CONFIG) {
  if (config.SUPABASE_URL) return `${config.SUPABASE_URL}/rest/v1/rpc/datos_campeonato?p_id=${encodeURIComponent(config.CAMPEONATO_ACTUAL)}`;
  return `datos/ejemplo/${config.CAMPEONATO_ACTUAL}.json`;
}

export function esEjemplo(url) {
  return url.startsWith("datos/ejemplo/");
}

export function cabecerasPublicas(config = CONFIG) {
  return { apikey: config.SUPABASE_KEY, Authorization: `Bearer ${config.SUPABASE_KEY}`, Accept: "application/json" };
}

/** Cargador para cargarDatos(): GET al RPC (PostgREST admite GET para funciones estables) o al JSON local. */
export async function cargadorDatos(url) {
  const r = await fetch(url, { cache: "no-cache", headers: esEjemplo(url) ? {} : cabecerasPublicas() });
  if (!r.ok) throw new Error(`No se pudieron cargar los datos (${r.status})`);
  return r.json();
}

let clientePromesa = null;

/** El UMD de supabase-js define una variable global solo si se carga como script clásico (no con import()). */
function cargarScript(src) {
  return new Promise((ok, mal) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = () => ok();
    s.onerror = () => mal(new Error(`No se pudo cargar ${src}`));
    document.head.append(s);
  });
}

/** Cliente supabase-js, solo para administración (entrada por correo y llamadas con sesión). */
export function cliente() {
  if (!clientePromesa) {
    clientePromesa = (globalThis.supabase ? Promise.resolve() : cargarScript("vendor/supabase.umd.js"))
      .then(() => globalThis.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit" } }));
  }
  return clientePromesa;
}
