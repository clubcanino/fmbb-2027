// Navegación por #/seccion/parametros. Sección desconocida o vacía → Ahora.
export const SECCIONES = ["ahora", "horarios", "equipos", "resultados", "mas", "admin", "pista", "agenda", "oficina", "premiaciones", "viajes", "ayuntamiento", "alojamiento", "salud", "patrocinadores", "participante", "mi"];

function partes(hash) {
  return String(hash || "").replace(/^#\/?/, "").split("/").filter(Boolean);
}

export function seccionDesdeHash(hash) {
  const s = partes(hash)[0];
  return SECCIONES.includes(s) ? s : "ahora";
}

export function parametrosDesdeHash(hash) {
  return partes(hash).slice(1).map((p) => { try { return decodeURIComponent(p); } catch { return p; } });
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
    try {
      // El contexto de pantalla hereda del global: si los datos se recargan, la pantalla los ve al repintar
      pantallas[seccion](raiz, Object.assign(Object.create(ctx), { params }));
    } catch (e) {
      console.error(e);
      const p = document.createElement("p");
      p.className = "vacio";
      p.textContent = ctx.textoError ? ctx.textoError() : "Error";
      raiz.replaceChildren(p);
    }
    globalThis.scrollTo?.(0, 0);
  };
  globalThis.addEventListener("hashchange", pintar);
  pintar();
  return pintar;
}
