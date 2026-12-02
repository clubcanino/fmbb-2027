// Ampliar y deslizar el plano: entero por defecto; pellizco, doble toque o botones para ampliar, y luego se desliza.
export const ZOOM_MIN = 1, ZOOM_MAX = 4;

export function limitarZoom(z) { return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)); }

// En pantallas estrechas (móvil) el plano entero queda pequeño: se arranca ampliado ×1,8 centrado en la zona deportiva
// (el 32 % de la anchura y el 60 % de la altura del plano completo, donde están los campos); doble toque vuelve al plano entero.
export const ZOOM_MOVIL = 1.8, ANCHO_ESTRECHO = 600, CENTRO_DEPORTIVO = { x: 0.32, y: 0.6 };
export function encuadreInicial({ anchoMarco, altoMarco }) {
  if (anchoMarco >= ANCHO_ESTRECHO) return { z: 1, scrollLeft: 0, scrollTop: 0 };
  const z = ZOOM_MOVIL, ancho = anchoMarco * z, alto = altoMarco * z;
  return { z, scrollLeft: Math.round(CENTRO_DEPORTIVO.x * ancho - anchoMarco / 2), scrollTop: Math.round(CENTRO_DEPORTIVO.y * alto - altoMarco / 2) };
}

/** Scroll necesario para que el punto (x, y) del marco siga bajo el dedo tras cambiar el zoom. */
export function desplazamientoTrasZoom({ scrollLeft, scrollTop, x, y, zAntes, zDespues }) {
  const k = zDespues / zAntes;
  return { scrollLeft: (scrollLeft + x) * k - x, scrollTop: (scrollTop + y) * k - y };
}

/**
 * hacerAmpliable(marco, plano): el marco tiene overflow:auto; el plano cambia de anchura según el zoom.
 * Devuelve { zoom(z, cx, cy), nivel() }.
 */
export function hacerAmpliable(marco, plano, { textos = {} } = {}) {
  let z = 1;
  function aplicar(nuevo, cx = marco.clientWidth / 2, cy = marco.clientHeight / 2) {
    const zDespues = limitarZoom(nuevo);
    if (zDespues === z) return;
    const d = desplazamientoTrasZoom({ scrollLeft: marco.scrollLeft, scrollTop: marco.scrollTop, x: cx, y: cy, zAntes: z, zDespues });
    z = zDespues;
    plano.style.width = z === 1 ? "" : `${Math.round(marco.clientWidth * z)}px`;
    marco.scrollLeft = d.scrollLeft; marco.scrollTop = d.scrollTop;
    marco.classList.toggle("ampliado", z > 1);
  }
  // Trackpad (pellizco → rueda con Ctrl) y ratón (Ctrl/Cmd + rueda)
  marco.addEventListener("wheel", (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    const r = marco.getBoundingClientRect();
    aplicar(z * Math.exp(-e.deltaY * 0.004), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  // Safari (Mac): eventos de gesto del trackpad
  let gestoZ = 1;
  marco.addEventListener("gesturestart", (e) => { e.preventDefault(); gestoZ = z; });
  marco.addEventListener("gesturechange", (e) => { e.preventDefault(); const r = marco.getBoundingClientRect(); aplicar(gestoZ * e.scale, e.clientX - r.left, e.clientY - r.top); });
  // Pellizco
  let pellizco = null;
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const centro = (t) => { const r = marco.getBoundingClientRect(); return { x: (t[0].clientX + t[1].clientX) / 2 - r.left, y: (t[0].clientY + t[1].clientY) / 2 - r.top }; };
  marco.addEventListener("touchstart", (e) => { if (e.touches.length === 2) pellizco = { d: dist(e.touches), z }; }, { passive: true });
  marco.addEventListener("touchmove", (e) => {
    if (e.touches.length === 2 && pellizco) { e.preventDefault(); const c = centro(e.touches); aplicar(pellizco.z * (dist(e.touches) / pellizco.d), c.x, c.y); }
  }, { passive: false });
  marco.addEventListener("touchend", () => { pellizco = null; }, { passive: true });
  // Doble toque: 1 ↔ 2,5 centrado en el toque
  let ultimoToque = 0;
  marco.addEventListener("click", (e) => {
    if (e.target.closest("a, button")) return;
    const ahora = Date.now();
    if (ahora - ultimoToque < 350) { const r = marco.getBoundingClientRect(); aplicar(z > 1 ? 1 : 2.5, e.clientX - r.left, e.clientY - r.top); }
    ultimoToque = ahora;
  });
  // Encuadre inicial cuando el marco ya está en la página (en móvil, ampliado sobre la zona deportiva)
  requestAnimationFrame(() => {
    if (!marco.isConnected || z !== 1) return;
    const e = encuadreInicial({ anchoMarco: marco.clientWidth, altoMarco: marco.clientHeight });
    if (e.z === 1) return;
    aplicar(e.z, 0, 0);
    marco.scrollLeft = e.scrollLeft; marco.scrollTop = e.scrollTop;
  });
  return { zoom: aplicar, nivel: () => z };
}
