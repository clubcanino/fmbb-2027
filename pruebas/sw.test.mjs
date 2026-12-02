import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8");

test("el service worker lleva versión", () => {
  assert.match(sw, /const VERSION = "e1-\d{4}-\d{2}-\d{2}/);
});

test("todo lo que precachea existe en el disco", () => {
  const lista = sw.match(/const PRECACHE = \[([\s\S]*?)\];/);
  assert.ok(lista, "no se encuentra PRECACHE");
  const rutas = [...lista[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(rutas.length >= 20, `solo ${rutas.length} rutas`);
  for (const r of rutas) {
    const ruta = r === "./" ? "index.html" : r;
    assert.ok(existsSync(new URL(`../${ruta}`, import.meta.url)), `falta ${r}`);
  }
  for (const obligatoria of ["index.html", "css/estilos.css", "js/app.js", "idiomas/es.json", "assets/plano.jpg", "datos/ejemplo/nacionales-2027.json"]) {
    assert.ok(rutas.includes(obligatoria), `PRECACHE no incluye ${obligatoria}`);
  }
});
