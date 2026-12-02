// Botón «Dónde estoy»: pide la posición al móvil (solo al tocar) y la pinta sobre el plano o dice a qué distancia estás.
import { t } from "./i18n.js";
import { el } from "./ui.js";
import { situar, enlaceComoLlegar } from "./geo.js";

/**
 * @param plano  el div .plano donde pintar el punto
 * @param geo    datos.geo
 * @param factorX  1 para el plano completo; 1/0.6 para el plano deportivo (recorte izquierdo del 60 %)
 */
export function botonPosicion(plano, geo, factorX = 1) {
  const mensaje = el("div", { class: "secundario-texto", style: { minHeight: "1.4rem" } });
  let punto = null;
  const boton = el("button", { class: "secundario", onclick: () => {
    if (!navigator.geolocation) { mensaje.textContent = t("geo.sinSoporte"); return; }
    mensaje.textContent = t("geo.buscando");
    navigator.geolocation.getCurrentPosition((pos) => {
      const r = situar(pos.coords.latitude, pos.coords.longitude, geo);
      punto?.remove();
      mensaje.replaceChildren();
      if (!r.enZona) {
        mensaje.append(t("geo.noLlegado", { km: (r.distanciaMetros / 1000).toFixed(1) }), " · ", el("a", { href: enlaceComoLlegar(geo.centro.lat, geo.centro.lng), target: "_blank", rel: "noopener" }, t("geo.comoLlegar")));
        return;
      }
      const x = r.x * factorX;
      if (r.fueraDelPlano || x < 0 || x > 100) { mensaje.textContent = t("geo.fueraPlano"); return; }
      punto = el("span", { class: "usuario", style: { left: `${x}%`, top: `${r.y}%` }, title: t("geo.enZona") });
      plano.append(punto);
      mensaje.textContent = t("geo.enZona");
    }, (e) => { console.warn(e); mensaje.textContent = t("geo.sinGps"); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  } }, "📍 ", t("geo.miPosicion"));
  return el("div", { style: { display: "flex", flexDirection: "column", gap: "0.3rem", margin: "0.5rem 0" } }, boton, mensaje);
}
