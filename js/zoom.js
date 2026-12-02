// Ampliar y deslizar el plano: entero por defecto; pellizco, doble toque o botones para ampliar, y luego se desliza.
export const ZOOM_MIN = 1, ZOOM_MAX = 4;

export function limitarZoom(z) { return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)); }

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
    botones.querySelector(".menos").disabled = z <= ZOOM_MIN;
    botones.querySelector(".mas").disabled = z >= ZOOM_MAX;
  }
  // Botones
  const botones = document.createElement("div");
  botones.className = "zoom-botones";
  botones.innerHTML = `<button type="button" class="mas" aria-label="${textos.ampliar || "+"}">＋</button><button type="button" class="menos" aria-label="${textos.reducir || "−"}" disabled>－</button><button type="button" class="entero" aria-label="${textos.entero || "1:1"}">⤢</button>`;
  botones.querySelector(".mas").onclick = () => aplicar(z * 1.5);
  botones.querySelector(".menos").onclick = () => aplicar(z / 1.5);
  botones.querySelector(".entero").onclick = () => aplicar(1);
  marco.append(botones);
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
  return { zoom: aplicar, nivel: () => z };
}
