import { test } from "node:test";
import assert from "node:assert/strict";
import { huella } from "../js/refresco.js";

test("la huella del directo ignora la marca de tiempo del servidor y cambia con el estado de una salida", () => {
  const a = { generado: "2027-02-20T09:00:00Z", salidas: [{ id: "s1", estado: "pendiente" }], calificaciones: [], estadosCampo: [], avisos: [], binomios: [] };
  const b = { ...a, generado: "2027-02-20T09:00:10Z" };
  assert.equal(huella(a), huella(b));
  const c = { ...a, salidas: [{ id: "s1", estado: "enPista" }] };
  assert.notEqual(huella(a), huella(c));
});
