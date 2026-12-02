// Panel del operador de pista (#/pista/<disciplina>/<dia>). Acciones optimistas: se aplican al instante en el móvil,
// se encolan (IndexedDB) y se envían a aplicar_accion; sin red se quedan en la cola y salen al volver.
import { t, idiomaActual } from "../i18n.js";
import { el, montar, titulo, fichaBinomio, etiquetaEstado, formatoDia, horaCorta } from "../ui.js";
import { ordenDelDia, estadoCampo, horaRealEstimada, diaEnEspana } from "../estado.js";
import { crearCola } from "../cola.js";
import { sesionActual, miPerfil, rpc } from "../sesion.js";
import { CAMPEONATO_ACTUAL } from "../config.js";

const estado = { perfil: undefined, seleccionada: null, confirmando: null, mensaje: "", enviando: false, pendientes: 0, cola: null };

function cola() { if (!estado.cola) estado.cola = crearCola(); return estado.cola; }

async function cargarPerfil() {
  try { estado.perfil = (await sesionActual()) ? await miPerfil() : null; } catch { estado.perfil = null; }
}

function puedeOperar(disciplinaId) {
  const p = estado.perfil;
  return !!p && (p.rol === "admin" || (p.rol === "operador" && (p.disciplinas || []).includes(disciplinaId)));
}

/** Envía la cola al servidor. Errores de permiso o de datos (no de red) marcan la acción como rechazada. */
async function enviarCola(ctx, repintar) {
  estado.enviando = true; repintar();
  const r = await cola().enviarPendientes(async (a) => {
    try { return await rpc("aplicar_accion", { p: a }); }
    catch (e) { const msg = String(e.message || e); if (/permiso|Sin permiso|inexistente|desconocido|Nada que deshacer|42501|P0001/i.test(msg)) { e.rechazada = true; } throw e; }
  }, { alRechazar: (a, e) => { estado.mensaje = t("pista.rechazada", { error: e.message }); } });
  estado.enviando = false; estado.pendientes = r.pendientes;
  if (r.enviadas || r.rechazadas) await ctx.recargarDatos?.();
  repintar();
}

function aplicarLocal(ctx, a) {
  const s = ctx.datos.salidas.find((x) => x.id === a.salidaId);
  const ahora = a.horaMovil;
  if (a.tipo === "entra" && s) { s.estado = "enPista"; s.horaEntrada = ahora; }
  if (a.tipo === "termina" && s) {
    s.estado = "terminado"; s.horaSalida = ahora; s.horaEntrada = s.horaEntrada || ahora;
    const sig = ctx.datos.salidas.filter((x) => x.campoId === s.campoId && x.dia === s.dia && x.estado === "pendiente" && x.orden > s.orden).sort((x, y) => x.orden - y.orden)[0];
    if (sig) { sig.estado = "enPista"; sig.horaEntrada = ahora; }
  }
  if (["saltado", "noPresentado", "retirado", "descalificado"].includes(a.tipo) && s) s.estado = a.tipo;
  if (a.tipo === "salta" && s) s.estado = "saltado";
  if (a.tipo === "reincorpora" && s) { s.estado = "pendiente"; s.horaEntrada = null; s.horaSalida = null; }
  if (a.tipo === "retraso" || a.tipo === "pausa") {
    ctx.datos.estadosCampo ||= [];
    let e = ctx.datos.estadosCampo.find((x) => x.campoId === a.datos.campoId && x.dia === a.datos.dia);
    if (!e) { e = { campoId: a.datos.campoId, dia: a.datos.dia, retrasoMin: 0, pausaHasta: null }; ctx.datos.estadosCampo.push(e); }
    if (a.tipo === "retraso") e.retrasoMin = (Number(e.retrasoMin) || 0) + a.datos.minutos;
    if (a.tipo === "pausa") e.pausaHasta = a.datos.hasta;
  }
}

async function accion(ctx, repintar, tipo, salida, datos = {}) {
  const disc = ctx.params[0];
  const campo = ctx.datos.disciplinas.find((d) => d.id === disc)?.campoId;
  const a = {
    id: crypto.randomUUID(), campeonatoId: CAMPEONATO_ACTUAL, disciplinaId: disc, salidaId: salida?.id || null, tipo,
    datos: { campoId: salida?.campoId || campo, dia: ctx.params[1], ...datos }, horaMovil: new Date().toISOString(),
  };
  aplicarLocal(ctx, a);
  estado.confirmando = null; estado.seleccionada = null;
  await cola().encolar(a);
  estado.pendientes = (await cola().pendientes()).length;
  repintar();
  enviarCola(ctx, repintar);
}

function selector(ctx) {
  const discs = ctx.datos.disciplinas.filter((d) => puedeOperar(d.id));
  const dias = [...new Set(ctx.datos.salidas.map((s) => s.dia))].sort();
  const hoy = diaEnEspana(ctx.ahora());
  return [
    titulo(t("pista.titulo"), "#/admin"),
    el("p", { class: "secundario-texto" }, t("pista.elegir")),
    discs.map((d) => el("div", { class: "tarjeta" }, el("h3", {}, d.nombre), el("div", { class: "chips" },
      (dias.length ? dias : [hoy]).map((dia) => el("a", { class: `chip${dia === hoy ? " activo" : ""}`, href: `#/pista/${d.id}/${dia}` }, formatoDia(dia, idiomaActual())))))),
  ];
}

function botonConfirmable(ctx, repintar, tipo, salida, texto, clase = "secundario") {
  const clave = `${tipo}:${salida?.id}`;
  const esta = estado.confirmando === clave;
  return el("button", { class: `${clase}${esta ? " confirmando" : ""}`, disabled: !salida, onclick: () => {
    if (esta) accion(ctx, repintar, tipo, salida);
    else { estado.confirmando = clave; repintar(); }
  } }, esta ? t("pista.confirmar") : texto);
}

function panel(ctx, repintar) {
  const [disc, dia] = ctx.params;
  const d = ctx.datos.disciplinas.find((x) => x.id === disc);
  const lista = ordenDelDia(disc, dia, ctx.datos);
  const campoId = lista[0]?.campoId || d?.campoId;
  const campo = ctx.datos.campos.find((c) => c.id === campoId);
  const e = estadoCampo(campoId, ctx.datos, ctx.ahora(), dia);
  const enPista = lista.find((s) => s.estado === "enPista");
  const siguiente = lista.find((s) => s.estado === "pendiente");
  const sel = lista.find((s) => s.id === estado.seleccionada) || null;
  const objetivo = sel || enPista || siguiente;
  const idioma = idiomaActual();
  const declarado = (ctx.datos.estadosCampo || []).find((x) => x.campoId === campoId && x.dia === dia);
  const clasePendientes = !navigator.onLine ? "sinred" : estado.pendientes ? "pendiente" : "";
  return [
    el("div", { class: "pista-cabecera" },
      titulo(campo?.nombre && campo.nombre !== d?.nombre ? `${d?.nombre || disc} · ${campo.nombre}` : `${d?.nombre || disc}`, "#/pista"),
      el("span", { class: `pista-red ${clasePendientes}` }, !navigator.onLine ? t("pista.sinRed") : estado.enviando ? t("pista.enviando") : estado.pendientes ? t("pista.pendientes", { n: estado.pendientes }) : t("pista.todoEnviado")),
    ),
    el("div", { class: "secundario-texto" }, formatoDia(dia, idioma), " · ", e.retrasoMin > 0 ? t("ahora.retraso", { n: e.retrasoMin }) : t("ahora.sinRetraso"),
      declarado?.retrasoMin ? ` · ${t("pista.retrasoDeclarado", { n: declarado.retrasoMin })}` : "",
      e.pausaHasta ? ` · ${t("pista.enPausaHasta", { hora: horaCorta(new Date(e.pausaHasta), idioma) })}` : ""),
    estado.mensaje ? el("p", { class: "provisional" }, estado.mensaje) : null,
    el("div", { class: "tarjeta pista-lista" }, lista.length === 0 ? el("p", { class: "vacio" }, t("ahora.sinActividad")) : lista.map((s) => el("div", {
      class: `fila${s.estado === "enPista" ? " enpista" : ""}${sel?.id === s.id ? " seleccionada" : ""}`,
      onclick: () => { estado.seleccionada = estado.seleccionada === s.id ? null : s.id; estado.confirmando = null; repintar(); },
    },
      el("span", { class: "hora" }, s.estado === "pendiente" ? horaCorta(horaRealEstimada(s, e.retrasoMin, e), idioma) : s.horaPrevista),
      el("div", { style: { flex: 1 } }, fichaBinomio(s.binomio, { categoria: true })),
      etiquetaEstado(s.estado),
    ))),
    el("div", { class: "secundario-texto" }, sel ? `${t("pista.seleccionada")}: ${sel.binomio?.dorsal} · ${sel.binomio?.guia}` : enPista ? "" : t("pista.toca")),
    el("div", { class: "pista-acciones" },
      el("div", { class: "principal" },
        el("button", { disabled: !(sel && sel.estado !== "enPista") && !(!sel && siguiente), onclick: () => accion(ctx, repintar, "entra", sel && sel.estado !== "enPista" ? sel : siguiente) }, "▶ ", t("pista.entra")),
        el("button", { class: "amarillo", disabled: !enPista, onclick: () => accion(ctx, repintar, "termina", enPista) }, "■ ", t("pista.termina")),
      ),
      el("div", { class: "secundaria" },
        el("button", { class: "secundario", onclick: () => accion(ctx, repintar, "deshacer", null) }, "↶ ", t("pista.deshacer")),
        el("button", { class: "secundario", disabled: !objetivo || objetivo.estado !== "pendiente", onclick: () => accion(ctx, repintar, "salta", objetivo) }, t("pista.saltar")),
        el("button", { class: "secundario", disabled: !sel || sel.estado === "pendiente", onclick: () => accion(ctx, repintar, "reincorpora", sel) }, t("pista.reincorporar")),
        botonConfirmable(ctx, repintar, "noPresentado", objetivo, t("pista.noPresentado")),
        botonConfirmable(ctx, repintar, "retirado", objetivo, t("pista.retirado")),
        botonConfirmable(ctx, repintar, "descalificado", objetivo, t("pista.descalificado")),
        el("button", { class: "secundario", onclick: () => accion(ctx, repintar, "retraso", null, { minutos: 5 }) }, t("pista.retrasoMas")),
        el("button", { class: "secundario", onclick: () => accion(ctx, repintar, "retraso", null, { minutos: -5 }) }, t("pista.retrasoMenos")),
        e.pausaHasta
          ? el("button", { class: "secundario", onclick: () => accion(ctx, repintar, "pausa", null, { hasta: null }) }, t("pista.finPausa"))
          : el("button", { class: "secundario", onclick: () => accion(ctx, repintar, "pausa", null, { hasta: new Date(Date.now() + 15 * 60000).toISOString() }) }, t("pista.pausa")),
      ),
    ),
  ];
}

export function pantallaPista(raiz, ctx) {
  const repintar = () => { raiz.replaceChildren(); pantallaPista(raiz, ctx); };
  if (estado.perfil === undefined) {
    montar(raiz, el("p", { class: "cargando" }, t("comun.cargando")));
    cargarPerfil().then(async () => { estado.pendientes = (await cola().pendientes().catch(() => [])).length; repintar(); if (estado.pendientes) enviarCola(ctx, repintar); });
    return;
  }
  if (!estado.perfil || !["admin", "operador"].includes(estado.perfil.rol)) { montar(raiz, titulo(t("pista.titulo"), "#/mas"), el("p", { class: "vacio" }, t("pista.sinAcceso"))); return; }
  if (!ctx.params[0] || !ctx.params[1]) { montar(raiz, ...selector(ctx)); return; }
  if (!puedeOperar(ctx.params[0])) { montar(raiz, titulo(t("pista.titulo"), "#/pista"), el("p", { class: "vacio" }, t("pista.sinAcceso"))); return; }
  if (!estado.escuchandoRed) { estado.escuchandoRed = true; window.addEventListener("online", () => enviarCola(ctx, repintar)); window.addEventListener("offline", repintar); }
  montar(raiz, ...panel(ctx, repintar));
}
