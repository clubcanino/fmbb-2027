// Textos de los archivos de datos que pueden venir en varios idiomas: "Hola" o {"es": "Hola", "en": "Hello", …}.
import { idiomaActual } from "./i18n.js";
export function texto(valor, idioma = idiomaActual()) {
  if (valor == null) return "";
  if (typeof valor !== "object") return String(valor);
  return valor[idioma] ?? valor.es ?? valor.en ?? Object.values(valor)[0] ?? "";
}
