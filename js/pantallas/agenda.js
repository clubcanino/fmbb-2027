// «Mi agenda»: próximas salidas de lo que sigo, con cuenta atrás que usa la hora real de la pista.
import { t, idiomaActual } from "../i18n.js";
import { el, montar, titulo, bandera, nombrePais, fichaBinomio, horaCorta, formatoDia } from "../ui.js";
import { crearSeguimiento, agenda } from "../seguimiento.js";

export const seguimiento = crearSeguimiento();
let temporizador = null;

export function cuentaAtras(ms) {
  if (ms <= 0) return "0:00";
  const totalMin = Math.round(ms / 60000);
  if (totalMin >= 48 * 60) return t("agenda.faltanDias", { d: Math.round(totalMin / 1440) });
  const h = Math.floor(totalMin / 60), m = totalMin % 60;
  return h ? `${h}:${String(m).padStart(2, "0")} h` : `${m} min`;
}

/** Botón «Seguir / Siguiendo» reutilizable. tipo: binomios | paises | disciplinas */
export function botonSeguir(tipo, id, repintar, etiqueta) {
  const activo = seguimiento.sigue(tipo, id);
  return el("button", { class: `boton-seguir ${activo ? "activo" : "secundario"}`, onclick: () => {
    if (!seguimiento.disponible()) { console.warn(t("agenda.sinGuardar")); return; }
    seguimiento.alternar(tipo, id); repintar();
  } }, activo ? "★ " + t("agenda.siguiendo") : "☆ " + (etiqueta || t("agenda.seguir")));
}

function entrada(e, ahora, idioma) {
  const enPista = e.salida.estado === "enPista";
  const ms = e.horaEstimada.getTime() - ahora.getTime();
  return el("a", { class: `agenda-entrada${enPista ? " enpista" : ""}`, href: `#/ahora/${e.salida.campoId}`, style: { textDecoration: "none", color: "inherit" } },
    el("div", { class: "cuenta" },
      el("b", {}, enPista ? "●" : cuentaAtras(ms)),
      el("small", {}, enPista ? t("agenda.ahoraMismo") : `${formatoDia(e.salida.dia, idioma)} ${horaCorta(e.horaEstimada, idioma)}`),
    ),
    el("div", {}, fichaBinomio(e.binomio), el("div", { class: "donde" }, `${e.disciplina?.nombre || ""} · ${e.salida.fase}${e.campo?.nombre && e.campo.nombre !== e.disciplina?.nombre ? " · " + e.campo.nombre : ""} · `, enPista ? t("agenda.ahoraMismo") : e.pendientesDelante ? t("agenda.porDelante", { n: e.pendientesDelante }) : t("agenda.nadiePorDelante"), e.estimado && !enPista ? ` · ${t("ahora.estimado")}` : "")),
    el("span", { class: "secundario-texto" }, "›"),
  );
}

export function pantallaAgenda(raiz, ctx) {
  const repintar = () => { raiz.replaceChildren(); pantallaAgenda(raiz, ctx); };
  if (temporizador) clearInterval(temporizador);
  temporizador = setInterval(() => { if (location.hash.startsWith("#/agenda") && document.visibilityState === "visible") repintar(); else clearInterval(temporizador); }, 30000);
  const sg = seguimiento.seguidos();
  const idioma = idiomaActual();
  const ahora = ctx.ahora();
  const lista = agenda(ctx.datos, sg, ahora);
  const nombreDisc = (id) => ctx.datos.disciplinas.find((d) => d.id === id)?.nombre || id;
  const nombreBin = (id) => { const b = ctx.datos.binomios.find((x) => x.id === id); return b ? `${b.dorsal} · ${b.guia}` : id; };
  const nada = !sg.binomios.length && !sg.paises.length && !sg.disciplinas.length;
  montar(raiz,
    el("h2", {}, t("agenda.titulo")),
    nada ? el("p", { class: "vacio" }, t("agenda.vacia")) : null,
    !nada && lista.length === 0 ? el("p", { class: "vacio" }, t("ahora.sinActividad")) : null,
    lista.length ? el("div", { class: "tarjeta" }, lista.map((e) => entrada(e, ahora, idioma))) : null,
    !nada ? [
      el("h3", {}, t("agenda.loQueSigues")),
      el("div", { class: "tarjeta" },
        sg.binomios.map((id) => el("div", { class: "fila" }, el("span", { style: { flex: 1 } }, nombreBin(id)), botonSeguir("binomios", id, repintar))),
        sg.paises.map((p) => el("div", { class: "fila" }, el("span", { style: { flex: 1 } }, bandera(p), " ", nombrePais(p)), botonSeguir("paises", p, repintar))),
        sg.disciplinas.map((d) => el("div", { class: "fila" }, el("span", { style: { flex: 1 } }, nombreDisc(d)), botonSeguir("disciplinas", d, repintar))),
      ),
    ] : null,
  );
}

/** Tarjeta corta para «Ahora»: la próxima salida seguida. */
export function avisoAgenda(ctx) {
  const sg = seguimiento.seguidos();
  if (!sg.binomios.length && !sg.paises.length && !sg.disciplinas.length) return null;
  const ahora = ctx.ahora();
  const prox = agenda(ctx.datos, sg, ahora)[0];
  if (!prox) return el("a", { class: "agenda-aviso", href: "#/agenda" }, "★ ", el("b", {}, t("agenda.titulo")), el("span", { style: { flex: 1 } }, t("ahora.sinActividad")), "›");
  const enPista = prox.salida.estado === "enPista";
  return el("a", { class: "agenda-aviso", href: "#/agenda" },
    "★ ", el("b", {}, enPista ? t("agenda.ahoraMismo") : cuentaAtras(prox.horaEstimada.getTime() - ahora.getTime())),
    el("span", { style: { flex: 1 } }, `${prox.binomio.dorsal} · ${prox.binomio.guia} · ${prox.campo?.nombre || ""}`), "›");
}
