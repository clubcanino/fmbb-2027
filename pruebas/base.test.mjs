import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), "utf8");

test("index.html tiene la pantalla, la barra y las cinco secciones", () => {
  const html = leer("index.html");
  assert.match(html, /id="pantalla"/);
  assert.match(html, /id="barra"/);
  for (const s of ["ahora", "horarios", "equipos", "resultados", "mas"]) {
    assert.match(html, new RegExp(`data-seccion="${s}"`), `falta la sección ${s}`);
  }
});

test("el manifiesto es instalable", () => {
  const m = JSON.parse(leer("manifest.webmanifest"));
  assert.equal(m.display, "standalone");
  assert.equal(m.start_url, "./");
  assert.equal(m.lang, "es");
  assert.ok(Array.isArray(m.icons) && m.icons.length >= 2, "hacen falta dos iconos");
});

test("la hoja de estilos define los colores de la marca", () => {
  const css = leer("css/estilos.css");
  assert.match(css, /--granate:\s*#8E1F1E/i);
  assert.match(css, /--amarillo:\s*#FFE600/i);
});
