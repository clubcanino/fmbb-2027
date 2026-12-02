// Formulario de entrada por correo (enlace mágico o código de seis cifras). Lo usan administración y «Mi perfil».
import { t } from "../i18n.js";
import { el, montar, titulo } from "../ui.js";
import { enviarEnlace, entrarConCodigo } from "../sesion.js";

/** estado: {correoEnlace, mensaje}; alEntrar() se llama tras validar el código. */
export function formularioEntrada(raiz, { estado, repintar, volverA = "#/mas", encabezado = t("admin.entrar"), ayuda = null, alEntrar }) {
  const estilo = { font: "inherit", minHeight: "44px", padding: "0 0.8rem", borderRadius: "10px", border: "1px solid var(--gris-claro)", width: "100%" };
  const correo = el("input", { type: "email", placeholder: t("admin.correo"), autocomplete: "email", value: estado.correoEnlace, style: estilo });
  const codigo = el("input", { type: "text", inputmode: "numeric", pattern: "[0-9]*", autocomplete: "one-time-code", placeholder: t("admin.codigo"), maxlength: 8, style: { ...estilo, letterSpacing: "0.2em", fontSize: "1.3rem" } });
  montar(raiz,
    titulo(encabezado, volverA),
    ayuda ? el("p", { class: "secundario-texto" }, ayuda) : null,
    el("div", { class: "tarjeta" },
      el("form", { onsubmit: async (ev) => {
        ev.preventDefault();
        try { await enviarEnlace(correo.value.trim()); estado.correoEnlace = correo.value.trim(); estado.mensaje = t("admin.enlaceEnviado", { correo: estado.correoEnlace }); }
        catch (e) { estado.mensaje = `${t("comun.error")} (${e.message})`; }
        repintar();
      } }, correo, el("p", {}, el("button", { type: "submit" }, t("admin.enviarEnlace")))),
      el("p", { class: "secundario-texto" }, estado.mensaje || ""),
      estado.correoEnlace ? el("form", { onsubmit: async (ev) => {
        ev.preventDefault();
        try { await entrarConCodigo(estado.correoEnlace, codigo.value.trim()); estado.mensaje = ""; await alEntrar(); }
        catch (e) { estado.mensaje = `${t("admin.codigoMal")} (${e.message})`; }
        repintar();
      } }, el("p", { class: "secundario-texto" }, t("admin.codigoAyuda")), codigo, el("p", {}, el("button", { type: "submit", class: "amarillo" }, t("admin.entrarConCodigo")))) : null,
    ),
  );
}
