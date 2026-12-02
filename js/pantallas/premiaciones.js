// Sala de exposición (lila 2): «Exposición de belleza» o «Premiaciones» (programa de ceremonias + resultados de todo).
import { t, idiomaActual } from "../i18n.js";
import { el, montar, titulo, bandera, formatoDia, nombrePais } from "../ui.js";
import { clasificar, clasificarEquipos } from "../clasificacion.js";
import { cargarLugares, lugarPorNombre, botonesNavegacion } from "../navegacion.js";

function tablaCorta(disc, datos) {
  const filas = clasificar(disc.id, null, datos).slice(0, 5);
  const n = datos.binomios.filter((b) => b.disciplinaId === disc.id).length;
  const equipos = clasificarEquipos(disc.id, null, datos).slice(0, 3);
  return el("div", { class: "tarjeta" },
    el("div", { class: "cabecera" }, el("h3", {}, disc.nombre), el("a", { href: `#/resultados/${disc.id}`, class: "secundario-texto" }, t("premiaciones.verCompleta"), " ›")),
    n === 0 ? el("p", { class: "vacio" }, t("premiaciones.sinParticipantes")) :
    filas.length === 0 ? el("p", { class: "vacio" }, t("resultados.sinResultados")) :
    filas.map((f) => el("div", { class: "fila" }, el("span", { class: "puesto" }, f.puesto), el("span", { class: "dorsal" }, f.binomio.dorsal), el("div", { style: { flex: 1 } }, el("div", { class: "guia" }, bandera(f.binomio.pais), " ", f.binomio.guia), el("div", { class: "secundario-texto" }, f.binomio.perro)), el("b", {}, f.total))),
    equipos.length ? [
      el("div", { class: "secundario-texto", style: { marginTop: "0.5rem" } }, t("resultados.porEquipos"), " · ", el("a", { href: `#/resultados/${disc.id}/equipos` }, t("premiaciones.verCompleta"), " ›")),
      equipos.map((e) => el("div", { class: "fila" }, el("span", { class: "puesto" }, e.puesto), el("div", { style: { flex: 1 } }, el("div", { class: "guia" }, bandera(e.pais), " ", nombrePais(e.pais)), !e.completo ? el("div", { class: "secundario-texto" }, t("resultados.equipoIncompleto")) : null), el("b", {}, e.total))),
    ] : null,
  );
}

export function pantallaPremiaciones(raiz, ctx) {
  const { datos, params } = ctx;
  const idioma = idiomaActual();
  if (params[0] !== "premios") {
    montar(raiz,
      titulo(t("premiaciones.titulo"), "#/ahora"),
      el("p", { class: "secundario-texto" }, t("premiaciones.elegir")),
      el("a", { class: "tarjeta enlace", href: "#/ahora/estructura", style: { display: "block", textDecoration: "none", color: "inherit" } }, el("h3", {}, "🐕 ", t("premiaciones.belleza")), el("div", { class: "secundario-texto" }, t("premiaciones.bellezaAyuda"))),
      el("a", { class: "tarjeta enlace", href: "#/premiaciones/premios", style: { display: "block", textDecoration: "none", color: "inherit" } }, el("h3", {}, "🏆 ", t("premiaciones.premios")), el("div", { class: "secundario-texto" }, t("premiaciones.premiosAyuda"))),
    );
    return;
  }
  cargarLugares().then(() => { if (!pantallaPremiaciones.lugaresListos) { pantallaPremiaciones.lugaresListos = true; if (location.hash.startsWith("#/premiaciones")) ctx.repintar(); } });
  const ceremonias = [...datos.actividades].sort((a, b) => (a.dia + a.hora).localeCompare(b.dia + b.hora));
  montar(raiz,
    titulo(t("premiaciones.premios"), "#/premiaciones"),
    el("h3", {}, t("premiaciones.ceremonias")),
    el("div", { class: "tarjeta" }, ceremonias.length === 0 ? el("p", { class: "vacio" }, "—") : ceremonias.map((a) => { const l = lugarPorNombre(a.lugar); return el("div", { class: "fila" }, el("span", { class: "hora" }, a.hora), el("div", { style: { flex: 1 } }, el("div", { class: "guia" }, a.nombre), el("div", { class: "secundario-texto" }, formatoDia(a.dia, idioma), " · ", a.lugar), l ? el("div", { style: { marginTop: "0.3rem" } }, botonesNavegacion(l.lat, l.lng, typeof l.nombre === "object" ? (l.nombre[idioma] || l.nombre.es) : l.nombre)) : null)); })),
    el("h3", {}, t("premiaciones.resultados")),
    datos.disciplinas.map((d) => tablaCorta(d, datos)),
  );
}
