import { test } from "node:test";
import assert from "node:assert/strict";
import { tamanoReducido, rutaFoto } from "../js/foto.js";

test("la foto se reduce para que el lado mayor mida como mucho 640 px, sin ampliar las pequeñas", () => {
  assert.deepEqual(tamanoReducido(3000, 4000), { ancho: 480, alto: 640 });
  assert.deepEqual(tamanoReducido(4000, 3000), { ancho: 640, alto: 480 });
  assert.deepEqual(tamanoReducido(300, 200), { ancho: 300, alto: 200 });
});

test("la foto de un binomio tiene una ruta fija en el almacén (subir otra la sustituye)", () => {
  assert.equal(rutaFoto("0f3a1c2e-1111-2222-3333-444444444444"), "binomios/0f3a1c2e-1111-2222-3333-444444444444.jpg");
});
