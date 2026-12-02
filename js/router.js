// Navegación por #/seccion/parametros. Sección desconocida o vacía → Ahora.
export const SECCIONES = ["ahora", "horarios", "equipos", "resultados", "mas"];

function partes(hash) {
  return String(hash || "").replace(/^#\/?/, "").split("/").filter(Boolean);
}

export function seccionDesdeHash(hash) {
  const s = partes(hash)[0];
  return SECCIONES.includes(s) ? s : "ahora";
}

export function parametrosDesdeHash(hash) {
  return partes(hash).slice(1).map(decodeURIComponent);
}

export function iniciarRouter(pantallas, raiz, ctx) {
  const pintar = () => {
    const hash = globalThis.location.hash;
    const seccion = seccionDesdeHash(hash);
    const params = parametrosDesdeHash(hash);
    for (const a of document.querySelectorAll("#barra a[data-seccion]")) {
      a.classList.toggle("activo", a.dataset.seccion === seccion);
    }
    raiz.replaceChildren();
    raiz.scrollTop = 0;
    pantallas[seccion](raiz, { ...ctx, params });
    globalThis.scrollTo?.(0, 0);
  };
  globalThis.addEventListener("hashchange", pintar);
  pintar();
  return pintar;
}
