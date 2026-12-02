// Idiomas de la app. es.json es la fuente; las claves que falten en otro idioma se muestran en español.
export const IDIOMAS = ["es", "en", "fr", "de"];
const CLAVE_GUARDADO = "fmbb.idioma";

let base = null;    // es.json
let activo = null;  // diccionario del idioma activo
let codigoActivo = "es";

export function detectarIdioma(navegadorLang, guardado) {
  if (guardado && IDIOMAS.includes(guardado)) return guardado;
  const dos = String(navegadorLang || "").slice(0, 2).toLowerCase();
  return IDIOMAS.includes(dos) ? dos : "en";
}

export function idiomaGuardado() {
  try { return globalThis.localStorage?.getItem(CLAVE_GUARDADO) || null; } catch { return null; }
}

export function guardarIdioma(codigo) {
  try { globalThis.localStorage?.setItem(CLAVE_GUARDADO, codigo); } catch { /* sin almacenamiento */ }
}

export async function cargadorFetch(codigo) {
  const r = await fetch(`idiomas/${codigo}.json`);
  if (!r.ok) throw new Error(`No se pudo cargar idiomas/${codigo}.json`);
  return r.json();
}

export async function cargarIdioma(codigo, cargador = cargadorFetch) {
  if (!IDIOMAS.includes(codigo)) codigo = "en";
  if (!base) base = await cargador("es");
  activo = codigo === "es" ? base : await cargador(codigo);
  codigoActivo = codigo;
}

export function idiomaActual() { return codigoActivo; }

function buscar(dic, clave) {
  let v = dic;
  for (const parte of clave.split(".")) {
    if (v == null || typeof v !== "object") return undefined;
    v = v[parte];
  }
  return typeof v === "string" ? v : undefined;
}

export function t(clave, params = {}) {
  let texto = buscar(activo, clave) ?? buscar(base, clave) ?? clave;
  for (const [k, v] of Object.entries(params)) texto = texto.split(`{${k}}`).join(String(v));
  return texto;
}

export function aplicarTraducciones(raiz = globalThis.document) {
  if (!raiz) return;
  for (const nodo of raiz.querySelectorAll("[data-t]")) nodo.textContent = t(nodo.dataset.t);
  if (raiz.documentElement) raiz.documentElement.lang = codigoActivo;
}
