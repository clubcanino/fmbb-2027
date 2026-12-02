// Feria del Perro: expositores con su logo y un enlace directo a su WhatsApp (datos/feria.json).
export function enlaceWhatsApp(numero, texto) {
  const n = String(numero).replace(/\D/g, "");
  return `https://wa.me/${n}${texto ? `?text=${encodeURIComponent(texto)}` : ""}`;
}

let cache = null;
export async function cargarFeria() {
  if (cache) return cache;
  try { const r = await fetch("datos/feria.json", { cache: "no-cache" }); cache = r.ok ? await r.json() : { expositores: [] }; }
  catch { cache = { expositores: [] }; }
  return cache;
}

let cacheRestauracion = null;
export async function cargarRestauracion() {
  if (cacheRestauracion) return cacheRestauracion;
  try { const r = await fetch("datos/restauracion.json", { cache: "no-cache" }); cacheRestauracion = r.ok ? await r.json() : { locales: [] }; }
  catch { cacheRestauracion = { locales: [] }; }
  return cacheRestauracion;
}
