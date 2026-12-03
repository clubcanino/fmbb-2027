import { t, IDIOMAS, idiomaActual, cargarIdioma, guardarIdioma, aplicarTraducciones } from "../i18n.js";
import { el, montar, titulo } from "../ui.js";
import { texto } from "../texto.js";
import { botonPosicion } from "../posicion.js";
import { enlaceGoogleMaps } from "../geo.js";
import { cargarFeria, cargarRestauracion, enlaceWhatsApp } from "../feria.js";
import { marcoPlano } from "./ahora.js";

const ICONO = { secretaria: "📋", oficina: "🪪", veterinario: "🩺", aparcamiento: "🅿️", paseo: "🐾", aseos: "🚻", restauracion: "🍽️", feria: "🎪", encuentro: "📍", canicross: "🏃", hotel: "🏨", apartamentos: "🏢", village: "🪪", premiaciones: "🏆", caravanas: "🚐", arco: "🏁" };

function seccionFeria(feria) {
  if (!feria.expositores.length) return null;
  return [
    el("h3", {}, t("feria.expositores")),
    el("div", { class: "expositores" }, feria.expositores.map((x) => el("a", { class: "expositor", href: enlaceWhatsApp(x.whatsapp, t("feria.saludo")), target: "_blank", rel: "noopener" },
      el("img", { src: x.logo, alt: x.nombre, loading: "lazy" }),
      el("span", { class: "nombre" }, x.nombre),
      el("span", { class: "wa" }, "💬 ", t("feria.escribir")),
    ))),
  ];
}

function botonEnlace(href, rotulo, clase = "secundario") {
  return el("a", { class: `boton ${clase}`, href, target: href.startsWith("tel:") || href.startsWith("mailto:") ? null : "_blank", rel: "noopener", style: { minHeight: "40px", padding: "0 0.8rem", fontSize: "0.9rem" } }, rotulo);
}

function tarjetaLocal(l) {
  return el("div", { class: "tarjeta" },
    el("div", { class: "guia" }, l.nombre),
    el("div", { class: "secundario-texto" }, texto(l.tipo), " · ", texto(l.zona)),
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
    el("p", { class: "secundario-texto" }, t("restauracion.ayuda", { fecha: r.comprobado })),
    el("div", { class: "secundario-texto", style: { fontWeight: 600, margin: "0.5rem 0 0.2rem" } }, t("restauracion.conServicios")),
    conServicios.map(tarjetaLocal),
    el("div", { class: "secundario-texto", style: { fontWeight: 600, margin: "0.8rem 0 0.2rem" } }, t("restauracion.soloTelefono")),
    soloTelefono.map(tarjetaLocal),
  ];
}

let feria = null; // se carga una vez; mientras llega, la sección no aparece
let restauracion = null;

const AZULEJOS = [
  { id: "mi", icono: "👤", clave: "mi.titulo", href: "#/mi" },
  { id: "plano", icono: "🗺️", clave: "mas.plano" },
  { id: "agenda", icono: "★", clave: "agenda.titulo", href: "#/agenda" },
  { id: "oficina", icono: "🪪", clave: "oficina.titulo", href: "#/oficina" },
  { id: "premiaciones", icono: "🏆", clave: "premiaciones.titulo", href: "#/premiaciones" },
  { id: "alojamiento", icono: "🏨", clave: "alojamiento.titulo", href: "#/alojamiento" },
  { id: "salud", icono: "🚑", clave: "salud.titulo", href: "#/salud" },
  { id: "viajes", icono: "✈️", clave: "viajes.titulo", href: "#/viajes" },
  { id: "ayuntamiento", logo: "marca/logos/san_fernando-peq.png", clave: "ayuntamiento.titulo", href: "#/ayuntamiento" },
  { id: "feria", icono: "🎪", clave: "feria.titulo" },
  { id: "restauracion", icono: "🍽️", clave: "restauracion.titulo" },
  { id: "patrocinadores", icono: "🤝", clave: "patrocinadores.titulo", href: "#/patrocinadores" },
  { id: "enlaces", icono: "🔗", clave: "mas.enlaces" },
  { id: "avisos", icono: "📣", clave: "mas.avisos" },
  { id: "idioma", icono: "🌐", clave: "mas.idioma" },
  { id: "admin", icono: "🔑", clave: "mas.administracion", href: "#/admin" },
];

function menu(ctx) {
  const nAvisos = (ctx.datos.avisos || []).length;
  return [
    el("h2", {}, t("mas.titulo")),
    el("div", { class: "azulejos" }, AZULEJOS.map((a) => el("a", { class: "azulejo", href: a.href || `#/mas/${a.id}` },
      el("span", { class: "icono" }, a.logo ? el("img", { src: a.logo, alt: "", style: { width: "40px", height: "40px", objectFit: "contain" } }) : a.icono, a.id === "avisos" && nAvisos ? el("span", { class: "contador" }, nAvisos) : null),
      el("span", { class: "nombre" }, t(a.clave))))),
    el("div", { class: "franja", style: { marginTop: "1rem" } }, el("img", { src: "marca/logos/franja_institucional-peq.png", alt: "CEPPB · FMBB · FCI · RSCE · San Fernando" })),
    el("p", { class: "secundario-texto", style: { textAlign: "center" } }, t("mas.copyright"), " · ", t("mas.version"), " e5"),
  ];
}

function seccionPlano(ctx) {
  const { datos } = ctx;
  const tipos = [...new Set(datos.puntos.map((p) => p.tipo))];
  const tipo = tipos.includes(ctx.params[1]) ? ctx.params[1] : null;
  const puntos = tipo ? datos.puntos.filter((p) => p.tipo === tipo) : datos.puntos;
  let dibujo;
  return [
    titulo(t("mas.plano"), "#/mas"),
    el("div", { class: "chips" },
      el("a", { class: `chip${tipo ? "" : " activo"}`, href: "#/mas/plano" }, t("comun.todas")),
      tipos.map((x) => el("a", { class: `chip${x === tipo ? " activo" : ""}`, href: `#/mas/plano/${x}` }, ICONO[x] || "•", " ", t(`servicio.${x}`))),
    ),
    marcoPlano(dibujo = el("div", { class: "plano" },
      el("img", { src: "assets/plano.jpg", alt: datos.campeonato.sede, width: 1600, height: 828 }),
      puntos.map((p) => el("span", { class: "servicio", style: { left: `${p.x}%`, top: `${p.y}%` }, title: p.nombre }, ICONO[p.tipo] || "•")),
    )),
    datos.geo ? botonPosicion(dibujo, datos.geo, 1) : null,
    el("div", { class: "tarjeta" }, puntos.map((p) => el("div", { class: "fila" }, el("span", { class: "bandera" }, ICONO[p.tipo] || "•"), el("div", { style: { flex: 1 } }, el("div", { class: "guia" }, p.nombre), el("div", { class: "secundario-texto" }, t(`servicio.${p.tipo}`))), p.lat != null ? el("a", { href: enlaceGoogleMaps(p.lat, p.lng), target: "_blank", rel: "noopener", class: "boton secundario", style: { minHeight: "40px", padding: "0 0.7rem" } }, "🗺") : null))),
  ];
}

function seccionEnlaces(ctx) {
  return [titulo(t("mas.enlaces"), "#/mas"), el("div", { class: "tarjeta" }, ctx.datos.enlaces.map((e) => el("a", { class: "fila", href: e.url, target: "_blank", rel: "noopener", style: { textDecoration: "none" } }, el("span", { style: { flex: 1, fontWeight: 600 } }, e.nombre), "↗")))];
}

function seccionAvisos(ctx) {
  const { datos } = ctx;
  return [titulo(t("mas.avisos"), "#/mas"), el("div", { class: "tarjeta" }, datos.avisos.length === 0 ? el("p", { class: "vacio" }, t("mas.sinAvisos")) :
    [...datos.avisos].sort((a, b) => b.fecha.localeCompare(a.fecha)).map((a) => el("div", { class: "fila" }, el("div", {}, el("div", { class: "secundario-texto" }, new Date(a.fecha).toLocaleString(idiomaActual(), { timeZone: "Europe/Madrid", dateStyle: "short", timeStyle: "short" })), el("div", {}, a.texto)))))];
}

function seccionIdioma(ctx) {
  return [titulo(t("mas.idioma"), "#/mas"), el("div", { class: "tarjeta selector-idioma" }, IDIOMAS.map((c) => el("button", { class: c === idiomaActual() ? "" : "secundario", onclick: async () => { guardarIdioma(c); await cargarIdioma(c); aplicarTraducciones(document); const sel = document.getElementById("selector-idioma"); if (sel) sel.value = c; ctx.repintar(); } }, t(`idiomas.${c}`))))];
}

export function pantallaMas(raiz, ctx) {
  const cual = ctx.params[0];
  if (!feria) { cargarFeria().then((f) => { feria = f; if (location.hash.startsWith("#/mas/feria")) ctx.repintar(); }); }
  if (!restauracion) { cargarRestauracion().then((r) => { restauracion = r; if (location.hash.startsWith("#/mas/restauracion")) ctx.repintar(); }); }
  const cargando = el("p", { class: "cargando" }, t("comun.cargando"));
  switch (cual) {
    case "plano": return montar(raiz, ...seccionPlano(ctx));
    case "feria": return montar(raiz, titulo(t("feria.titulo"), "#/mas"), feria ? seccionFeria(feria) : cargando);
    case "restauracion": return montar(raiz, titulo(t("restauracion.titulo"), "#/mas"), restauracion ? seccionRestauracion(restauracion) : cargando);
    case "enlaces": return montar(raiz, ...seccionEnlaces(ctx));
    case "avisos": return montar(raiz, ...seccionAvisos(ctx));
    case "idioma": return montar(raiz, ...seccionIdioma(ctx));
    default: return montar(raiz, ...menu(ctx));
  }
}
