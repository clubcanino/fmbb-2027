import { test } from "node:test";
import assert from "node:assert/strict";
import { texto } from "../js/texto.js";

test("texto() elige el idioma pedido y cae al español", () => {
  assert.equal(texto({ es: "Hola", en: "Hello" }, "en"), "Hello");
  assert.equal(texto({ es: "Hola", en: "Hello" }, "de"), "Hola");
  assert.equal(texto("Fijo", "fr"), "Fijo");
  assert.equal(texto(null, "fr"), "");
});
