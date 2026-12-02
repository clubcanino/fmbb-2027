// Avisos (mensajes de difusión): los escriben administración y comunicación; los ve todo el mundo.
import { t, idiomaActual } from "../i18n.js";
import { el, montar, titulo } from "../ui.js";
import { rpc } from "../sesion.js";
import { CAMPEONATO_ACTUAL } from "../config.js";

const estado = { mensaje: "", enviando: false };
const estilo = { font: "inherit", minHeight: "44px", padding: "0.6rem 0.8rem", borderRadius: "10px", border: "1px solid var(--gris-claro)", width: "100%", background: "var(--blanco)" };

export function pantallaAvisos(raiz, ctx) {
  const repintar = () => { raiz.replaceChildren(); pantallaAvisos(raiz, ctx); };
  if (!ctx.perfil || !["admin", "comunicacion"].includes(ctx.perfil.rol)) { montar(raiz, titulo(t("admin.avisosTitulo"), "#/admin"), el("p", { class: "vacio" }, t("admin.soloAdmin"))); return; }
  const texto = el("textarea", { rows: 3, placeholder: t("admin.avisoTexto"), style: { ...estilo, minHeight: "90px", resize: "vertical" } });
  const para = el("select", { style: estilo }, el("option", { value: "" }, t("admin.avisoTodos")), ctx.datos.disciplinas.map((d) => el("option", { value: d.id }, d.nombre)));
  const mensaje = estado.mensaje; estado.mensaje = "";
  const idioma = idiomaActual();
  montar(raiz,
    titulo(t("admin.avisosTitulo"), "#/admin"),
    el("p", { class: "secundario-texto" }, t("admin.avisoAyuda")),
    mensaje ? el("p", { class: "provisional" }, mensaje) : null,
    el("form", { class: "tarjeta", onsubmit: async (ev) => {
      ev.preventDefault();
      if (estado.enviando) return;
      estado.enviando = true;
      try { await rpc("publicar_aviso", { p_campeonato: CAMPEONATO_ACTUAL, p_texto: texto.value, p_disciplina: para.value || null }); estado.mensaje = t("admin.avisoPublicado"); await ctx.recargarDatos?.(); }
      catch (e) { estado.mensaje = `${t("comun.error")} (${e.message})`; }
      estado.enviando = false; repintar();
    } },
      el("p", {}, texto),
      el("p", {}, el("div", { class: "secundario-texto" }, t("admin.avisoPara")), para),
      el("p", {}, el("button", { type: "submit", disabled: estado.enviando }, "📣 ", t("admin.publicarAviso"))),
    ),
    el("h3", {}, t("mas.avisos")),
    el("div", { class: "tarjeta" }, ctx.datos.avisos.length === 0 ? el("p", { class: "vacio" }, t("mas.sinAvisos")) :
      ctx.datos.avisos.map((a) => el("div", { class: "fila" },
        el("div", { style: { flex: 1 } }, el("div", { class: "secundario-texto" }, new Date(a.fecha).toLocaleString(idioma, { timeZone: "Europe/Madrid", dateStyle: "short", timeStyle: "short" }), a.disciplinaId ? ` · ${ctx.datos.disciplinas.find((d) => d.id === a.disciplinaId)?.nombre || a.disciplinaId}` : ` · ${t("admin.avisoTodos")}`), el("div", {}, a.texto)),
        el("button", { class: "secundario", style: { minHeight: "36px" }, onclick: async () => { try { await rpc("ocultar_aviso", { p_id: a.id, p_publicado: false }); await ctx.recargarDatos?.(); } catch (e) { estado.mensaje = `${t("comun.error")} (${e.message})`; } repintar(); } }, t("admin.ocultar")),
      ))),
  );
}
