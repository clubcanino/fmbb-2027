import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";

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

test("los chips son táctiles (44 px) y el naranja tiene contraste con texto claro", () => {
  const css = leer("css/estilos.css");
  assert.match(css, /\.chip \{[^}]*min-height: 44px/);
  assert.match(css, /--naranja:\s*#A8540F/i);
});

test("la cabecera y la franja usan copias ligeras de los logotipos", () => {
  const html = leer("index.html");
  assert.match(html, /marca\/logos\/campeonato_spain_2027-peq\.png/);
  for (const f of ["marca/logos/campeonato_spain_2027-peq.png", "marca/logos/franja_institucional-peq.png", "assets/plano-movil.jpg", "assets/plano-deportivo-movil.jpg"]) {
    const bytes = statSync(new URL(`../${f}`, import.meta.url)).size;
    assert.ok(bytes < 160_000, `${f} pesa ${bytes} bytes`);
  }
});

test("la cabecera lleva un selector de idioma con las cuatro lenguas", () => {
  const html = leer("index.html");
  assert.match(html, /<select id="selector-idioma"/);
  for (const c of ["es", "en", "fr", "de"]) assert.match(html, new RegExp(`<option value="${c}"`), `falta ${c}`);
});
