import { t, IDIOMAS, idiomaActual, cargarIdioma, guardarIdioma, aplicarTraducciones } from "../i18n.js";
import { el, montar } from "../ui.js";
import { botonPosicion } from "../posicion.js";
import { enlaceGoogleMaps } from "../geo.js";
import { cargarFeria, cargarRestauracion, enlaceWhatsApp } from "../feria.js";
import { marcoPlano } from "./ahora.js";

const ICONO = { secretaria: "📋", oficina: "🪪", veterinario: "🩺", aparcamiento: "🅿️", paseo: "🐾", aseos: "🚻", restauracion: "🍽️", feria: "🎪", encuentro: "📍", canicross: "🏃", hotel: "🏨", village: "🪪", premiaciones: "🏆", caravanas: "🚐", arco: "🏁" };

function seccionFeria(feria) {
  if (!feria.expositores.length) return null;
  return [
    el("h3", {}, t("feria.titulo"), " · ", t("feria.expositores")),
    el("div", { class: "expositores" }, feria.expositores.map((x) => el("a", { class: "expositor", href: enlaceWhatsApp(x.whatsapp, t("feria.saludo")), target: "_blank", rel: "noopener" },
      el("img", { src: x.logo, alt: x.nombre, loading: "lazy" }),
      el("span", { class: "nombre" }, x.nombre),
      el("span", { class: "wa" }, "💬 ", t("feria.escribir")),
    ))),
  ];
}

function botonEnlace(href, texto, clase = "secundario") {
  return el("a", { class: `boton ${clase}`, href, target: href.startsWith("tel:") || href.startsWith("mailto:") ? null : "_blank", rel: "noopener", style: { minHeight: "40px", padding: "0 0.8rem", fontSize: "0.9rem" } }, texto);
}

function tarjetaLocal(l) {
  return el("div", { class: "tarjeta" },
    el("div", { class: "guia" }, l.nombre),
    el("div", { class: "secundario-texto" }, l.tipo, " · ", l.zona),
    el("div", { style: { display: "flex", gap: "0.4rem", flexWrap: "wrap", marginTop: "0.5rem" } },
      l.reserva ? botonEnlace(l.reserva, "📅 " + t("restauracion.reservar"), "amarillo") : null,
      l.domicilio ? botonEnlace(l.domicilio, "🛵 " + t("restauracion.domicilio")) : null,
      l.recogida ? botonEnlace(l.recogida, "🥡 " + t("restauracion.recogida")) : null,
      l.grupos ? botonEnlace(l.grupos, "👥 " + t("restauracion.grupos")) : null,
      l.whatsapp ? botonEnlace(enlaceWhatsApp(l.whatsapp), "💬 WhatsApp") : null,
      botonEnlace(`tel:+34${l.telefono}`, "📞 " + t("restauracion.llamar")),
      l.web ? botonEnlace(l.web, "🌐 " + t("restauracion.web")) : null,
    ),
  );
}

function seccionRestauracion(r) {
  if (!r.locales?.length) return null;
  const conServicios = r.locales.filter((l) => l.reserva || l.domicilio || l.recogida);
  const soloTelefono = r.locales.filter((l) => !(l.reserva || l.domicilio || l.recogida));
  return [
    el("h3", {}, "🍽️ ", t("restauracion.titulo")),
    el("p", { class: "secundario-texto" }, t("restauracion.ayuda", { fecha: r.comprobado })),
    el("div", { class: "secundario-texto", style: { fontWeight: 600, margin: "0.5rem 0 0.2rem" } }, t("restauracion.conServicios")),
    conServicios.map(tarjetaLocal),
    el("div", { class: "secundario-texto", style: { fontWeight: 600, margin: "0.8rem 0 0.2rem" } }, t("restauracion.soloTelefono")),
    soloTelefono.map(tarjetaLocal),
  ];
}

let feria = null; // se carga una vez; mientras llega, la sección no aparece
let restauracion = null;
export function pantallaMas(raiz, ctx) {
  const { datos } = ctx;
  let dibujo;
  if (!feria) { cargarFeria().then((f) => { feria = f; if (location.hash.startsWith("#/mas")) ctx.repintar(); }); }
  if (!restauracion) { cargarRestauracion().then((r) => { restauracion = r; if (location.hash.startsWith("#/mas")) ctx.repintar(); }); }
  const tipos = [...new Set(datos.puntos.map((p) => p.tipo))];
  const tipo = tipos.includes(ctx.params[0]) ? ctx.params[0] : null;
  const puntos = tipo ? datos.puntos.filter((p) => p.tipo === tipo) : datos.puntos;
  montar(raiz, 
    el("h2", {}, t("mas.titulo")),
    el("h3", {}, t("mas.plano")),
    el("div", { class: "chips" },
      el("a", { class: `chip${tipo ? "" : " activo"}`, href: "#/mas" }, t("comun.todas")),
      tipos.map((x) => el("a", { class: `chip${x === tipo ? " activo" : ""}`, href: `#/mas/${x}` }, ICONO[x] || "•", " ", t(`servicio.${x}`))),
    ),
    marcoPlano(dibujo = el("div", { class: "plano" },
      el("img", { src: "assets/plano.jpg", alt: datos.campeonato.sede, width: 1600, height: 828 }),
      puntos.map((p) => el("span", { class: "servicio", style: { left: `${p.x}%`, top: `${p.y}%` }, title: p.nombre }, ICONO[p.tipo] || "•")),
    )),
    el("p", { class: "plano-pista" }, t("ahora.deslizar")),
    datos.geo ? botonPosicion(dibujo, datos.geo, 1) : null,
    el("div", { class: "tarjeta" }, puntos.map((p) => el("div", { class: "fila" }, el("span", { class: "bandera" }, ICONO[p.tipo] || "•"), el("div", { style: { flex: 1 } }, el("div", { class: "guia" }, p.nombre), el("div", { class: "secundario-texto" }, t(`servicio.${p.tipo}`))), p.lat != null ? el("a", { href: enlaceGoogleMaps(p.lat, p.lng), target: "_blank", rel: "noopener", class: "boton secundario", style: { minHeight: "40px", padding: "0 0.7rem" } }, "🗺") : null))),
    el("h3", {}, t("agenda.titulo")),
    el("p", {}, el("a", { class: "boton secundario", href: "#/agenda" }, "★ ", t("agenda.ver"))),
    el("h3", {}, t("oficina.titulo")),
    el("p", { style: { display: "flex", gap: "0.5rem", flexWrap: "wrap" } }, el("a", { class: "boton secundario", href: "#/oficina" }, "🪪 ", t("oficina.titulo")), el("a", { class: "boton secundario", href: "#/premiaciones" }, "🏆 ", t("premiaciones.titulo")), el("a", { class: "boton secundario", href: "#/viajes" }, "✈️ ", t("viajes.titulo"))),
    feria ? seccionFeria(feria) : null,
    restauracion ? seccionRestauracion(restauracion) : null,
    el("h3", {}, t("mas.enlaces")),
    el("div", { class: "tarjeta" }, datos.enlaces.map((e) => el("a", { class: "fila", href: e.url, target: "_blank", rel: "noopener", style: { textDecoration: "none" } }, el("span", { style: { flex: 1, fontWeight: 600 } }, e.nombre), "↗"))),
    el("h3", {}, t("mas.avisos")),
    el("div", { class: "tarjeta" }, datos.avisos.length === 0 ? el("p", { class: "vacio" }, t("mas.sinAvisos")) :
      [...datos.avisos].sort((a, b) => b.fecha.localeCompare(a.fecha)).map((a) => el("div", { class: "fila" }, el("div", {}, el("div", { class: "secundario-texto" }, new Date(a.fecha).toLocaleString(idiomaActual(), { timeZone: "Europe/Madrid", dateStyle: "short", timeStyle: "short" })), el("div", {}, a.texto))))),
    el("h3", {}, t("mas.idioma")),
    el("div", { class: "tarjeta selector-idioma" }, IDIOMAS.map((c) => el("button", { class: c === idiomaActual() ? "" : "secundario", onclick: async () => { guardarIdioma(c); await cargarIdioma(c); aplicarTraducciones(document); const sel = document.getElementById("selector-idioma"); if (sel) sel.value = c; ctx.repintar(); } }, t(`idiomas.${c}`)))),
    el("h3", {}, t("mas.organizan")),
    el("div", { class: "franja" }, el("img", { src: "marca/logos/franja_institucional-peq.png", alt: "CEPPB · FMBB · FCI · RSCE · San Fernando" })),
    el("h3", {}, t("mas.patrocinadores")),
    el("p", { class: "vacio" }, t("comun.proximamente")),
    el("p", { class: "secundario-texto", style: { textAlign: "center" } }, el("a", { href: "#/admin/importar" }, t("mas.administracion")), " · ", t("mas.version"), " e2a"),
  );
}
