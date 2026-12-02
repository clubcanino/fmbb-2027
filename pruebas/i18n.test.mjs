import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { detectarIdioma, cargarIdioma, t, idiomaActual } from "../js/i18n.js";

const json = (c) => JSON.parse(readFileSync(new URL(`../idiomas/${c}.json`, import.meta.url), "utf8"));
const aplanar = (o, p = "") => Object.entries(o).flatMap(([k, v]) =>
  typeof v === "object" && v !== null ? aplanar(v, `${p}${k}.`) : [`${p}${k}`]);

test("las cuatro lenguas tienen exactamente las mismas claves que es.json", () => {
  const es = aplanar(json("es")).sort();
  for (const c of ["en", "fr", "de"]) {
    assert.deepEqual(aplanar(json(c)).sort(), es, `claves distintas en ${c}.json`);
  }
});

test("detecta el idioma del móvil por los dos primeros caracteres", () => {
  assert.equal(detectarIdioma("de-AT", null), "de");
  assert.equal(detectarIdioma("es-MX", null), "es");
  assert.equal(detectarIdioma("pt-BR", null), "en");
});

test("el idioma guardado manda sobre el del móvil", () => {
  assert.equal(detectarIdioma("pt-BR", "fr"), "fr");
  assert.equal(detectarIdioma("de-DE", "es"), "es");
});

test("una clave que falta en fr se muestra en español", async () => {
  const fr = json("fr");
  delete fr.ahora.titulo;
  await cargarIdioma("fr", async (c) => (c === "fr" ? fr : json(c)));
  assert.equal(idiomaActual(), "fr");
  assert.equal(t("ahora.titulo"), json("es").ahora.titulo);
  assert.equal(t("nav.ahora"), fr.nav.ahora);
});

test("una clave que no existe en ningún idioma devuelve la propia clave", async () => {
  await cargarIdioma("es", async (c) => json(c));
  assert.equal(t("x.noExiste"), "x.noExiste");
});

test("sustituye parámetros", async () => {
  await cargarIdioma("es", async (c) => json(c));
  assert.equal(t("ahora.retraso", { n: 12 }), json("es").ahora.retraso.replace("{n}", "12"));
  assert.ok(!t("ahora.retraso", { n: 12 }).includes("{n}"));
});
