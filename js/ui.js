import { t } from "./i18n.js";

/** Aplana listas de hijos y quita null, undefined y false (DOM.append los pintaría como texto). */
export function hijosLimpios(hijos) {
  return hijos.flat(Infinity).filter((h) => h != null && h !== false);
}

/** Añade hijos a un nodo sin que los null se conviertan en texto. */
export function montar(raiz, ...hijos) {
  raiz.append(...hijosLimpios(hijos).map((h) => (h instanceof Node ? h : document.createTextNode(String(h)))));
  return raiz;
}

/** Crea un elemento: el("div", {class: "x", onclick: fn}, hijos...). */
export function el(tag, atributos = {}, ...hijos) {
  const nodo = document.createElement(tag);
  for (const [k, v] of Object.entries(atributos || {})) {
    if (v == null || v === false) continue;
    if (k === "class") nodo.className = v;
    else if (k.startsWith("on") && typeof v === "function") nodo.addEventListener(k.slice(2), v);
    else if (k === "dataset") Object.assign(nodo.dataset, v);
    else if (k === "style" && typeof v === "object") Object.assign(nodo.style, v);
    else nodo.setAttribute(k, v === true ? "" : v);
  }
  return montar(nodo, ...hijos);
}

/** Bandera emoji a partir del código ISO-2. */
export function bandera(pais) {
  const c = String(pais || "").toUpperCase();
  if (!/^[A-Z]{2}$/.test(c)) return "🏳️";
  return String.fromCodePoint(...[...c].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));
}

export function nombrePais(pais) {
  const clave = `pais.${String(pais || "").toUpperCase()}`;
  const nombre = t(clave);
  return nombre === clave ? pais : nombre;
}

export function fichaBinomio(b, extra = {}) {
  if (!b) return el("span", { class: "secundario-texto" }, "—");
  return el("div", { class: "binomio" },
    extra.foto && b.fotoUrl ? el("img", { class: "foto-mini", src: b.fotoUrl, alt: "", loading: "lazy" }) : null,
    el("span", { class: "dorsal" }, b.dorsal),
    el("div", { class: "nombres" },
      el("div", { class: "guia" }, el("span", { class: "bandera" }, bandera(b.pais)), " ", b.guia),
      el("div", { class: "perro" }, b.perro, extra.categoria && b.categoria ? ` · ${b.categoria}` : ""),
    ),
    extra.derecha || null,
  );
}

export function etiquetaEstado(estado) {
  const clase = { enPista: "verde", terminado: "gris", pendiente: "amarilla", saltado: "naranja", noPresentado: "naranja", retirado: "naranja", descalificado: "naranja" }[estado] || "gris";
  return el("span", { class: `etiqueta ${clase}` }, t(`estado.${estado}`));
}

export function titulo(texto, volverA) {
  return el("div", { class: "cabecera" },
    volverA ? el("a", { class: "volver", href: volverA }, "‹ ", t("comun.volver")) : null,
    el("h2", {}, texto),
  );
}

export function formatoDia(dia, idioma) {
  const [a, m, d] = dia.split("-").map(Number);
  return new Intl.DateTimeFormat(idioma, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(a, m - 1, d)));
}

export function horaCorta(fecha, idioma) {
  return new Intl.DateTimeFormat(idioma, { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid", hourCycle: "h23" }).format(fecha);
}
