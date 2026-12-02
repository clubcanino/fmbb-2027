import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { huellaPrecache } from "../herramientas/huella.mjs";

const sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8");

test("el service worker lleva versión", () => {
  assert.match(sw, /const VERSION = "e1-[0-9a-f]{8}"/);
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

test("la versión del service worker lleva la huella actual de los archivos precacheados", () => {
  const version = sw.match(/const VERSION = "([^"]+)"/)[1];
  assert.ok(version.endsWith(`-${huellaPrecache()}`), `VERSION es ${version}; ejecuta npm run huella`);
});

test("precachea saltándose la caché HTTP y no guarda respuestas de error", () => {
  assert.match(sw, /cache: "reload"/);
  assert.match(sw, /\.ok/);
});
