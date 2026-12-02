// Oficina virtual (village): atención al visitante y al participante por WhatsApp.
import { t } from "../i18n.js";
import { el, montar, titulo } from "../ui.js";
import { enlaceWhatsApp } from "../feria.js";

function tarjeta(clave, numero, saludo) {
  const hay = numero && String(numero).replace(/\D/g, "").length >= 9;
  return el("div", { class: "tarjeta" },
    el("h3", {}, t(`oficina.${clave}`)),
    el("p", { class: "secundario-texto" }, t(`oficina.${clave}Ayuda`)),
    hay ? el("a", { class: "boton", href: enlaceWhatsApp(numero, saludo), target: "_blank", rel: "noopener", style: { background: "#128C7E" } }, "💬 WhatsApp")
        : el("span", { class: "etiqueta gris" }, t("oficina.sinNumero")),
  );
}

export function pantallaOficina(raiz, ctx) {
  const o = ctx.datos.oficina || {};
  montar(raiz,
    titulo(t("oficina.titulo"), "#/ahora"),
    el("p", { class: "secundario-texto" }, t("oficina.ayuda")),
    tarjeta("visitante", o.visitante?.whatsapp, t("oficina.saludoVisitante")),
    tarjeta("participante", o.participante?.whatsapp, t("oficina.saludoParticipante")),
  );
}
