// Tarjeta de la ceremonia de apertura (en «Ahora») con el punto de encuentro y botones de navegación.
import { t, idiomaActual } from "../i18n.js";
import { el, formatoDia } from "../ui.js";
import { cargarLugares, lugarPorNombre, botonesNavegacion } from "../navegacion.js";
import { fechaEnEspana } from "../estado.js";
import { texto } from "../texto.js";

let lugaresListos = false;

export function tarjetaCeremonia(ctx) {
  const { datos } = ctx;
  if (!lugaresListos) { cargarLugares().then(() => { lugaresListos = true; ctx.repintar(); }); return null; }
  const acts = datos.actividades || [];
  const ceremonia = acts.find((a) => /apertura/i.test(a.nombre) && !/encuentro/i.test(a.nombre));
  if (!ceremonia) return null;
  const fin = fechaEnEspana(ceremonia.dia, ceremonia.hora).getTime() + 3 * 3600 * 1000;
  if (ctx.ahora().getTime() > fin) return null; // ya celebrada
  const encuentro = acts.find((a) => /encuentro/i.test(a.nombre) && /apertura|ceremonia/i.test(a.nombre) && a.dia === ceremonia.dia);
  const idioma = idiomaActual();
  const fila = (a, etiqueta) => {
    const lugar = lugarPorNombre(a.lugar);
    return el("div", { style: { marginTop: "0.5rem" } },
      el("div", { class: "secundario-texto" }, etiqueta),
      el("div", { class: "guia" }, formatoDia(a.dia, idioma), " · ", a.hora, " · ", lugar ? texto(lugar.nombre) : a.lugar),
      lugar ? el("div", { style: { marginTop: "0.3rem" } }, botonesNavegacion(lugar.lat, lugar.lng, texto(lugar.nombre))) : null,
    );
  };
  // Plegada por defecto: una línea con el título y la fecha; se despliega si se quiere
  return el("details", { class: "tarjeta plegable", style: { borderLeft: "6px solid var(--amarillo)" } },
    el("summary", {}, el("span", { class: "guia" }, "🎉 ", t("ceremonia.titulo")), el("span", { class: "secundario-texto" }, " · ", formatoDia(ceremonia.dia, idioma), " · ", ceremonia.hora)),
    encuentro ? fila(encuentro, t("ceremonia.encuentro")) : null,
    fila(ceremonia, t("ceremonia.donde")),
  );
}
