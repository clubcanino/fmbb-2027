import { test } from "node:test";
import assert from "node:assert/strict";
import { seccionDesdeHash, parametrosDesdeHash } from "../js/router.js";

test("un hash vacío o desconocido lleva a Ahora", () => {
  assert.equal(seccionDesdeHash(""), "ahora");
  assert.equal(seccionDesdeHash("#/"), "ahora");
  assert.equal(seccionDesdeHash("#/loquesea"), "ahora");
});

test("un hash conocido lleva a su sección, con o sin parámetros", () => {
  assert.equal(seccionDesdeHash("#/equipos"), "equipos");
  assert.equal(seccionDesdeHash("#/equipos/IGP"), "equipos");
  assert.deepEqual(parametrosDesdeHash("#/equipos/b001"), ["b001"]);
  assert.deepEqual(parametrosDesdeHash("#/ahora"), []);
});

test("un hash mal codificado no revienta: se devuelve tal cual", () => {
  assert.deepEqual(parametrosDesdeHash("#/equipos/%"), ["%"]);
  assert.deepEqual(parametrosDesdeHash("#/equipos/%E0"), ["%E0"]);
});

test("la administración tiene su propia sección", () => {
  assert.equal(seccionDesdeHash("#/admin/importar"), "admin");
  assert.deepEqual(parametrosDesdeHash("#/admin/importar"), ["importar"]);
});

test("el panel de pista tiene su sección y sus parámetros", () => {
  assert.equal(seccionDesdeHash("#/pista/igp/2027-02-20"), "pista");
  assert.deepEqual(parametrosDesdeHash("#/pista/igp/2027-02-20"), ["igp", "2027-02-20"]);
});

test("Mi agenda tiene su sección", () => {
  assert.equal(seccionDesdeHash("#/agenda"), "agenda");
});

test("la oficina virtual y las premiaciones tienen sección", () => {
  assert.equal(seccionDesdeHash("#/oficina"), "oficina");
  assert.equal(seccionDesdeHash("#/premiaciones/premios"), "premiaciones");
});

test("Viajes tiene sección", () => { assert.equal(seccionDesdeHash("#/viajes"), "viajes"); });

test("El Ayuntamiento tiene sección", () => { assert.equal(seccionDesdeHash("#/ayuntamiento"), "ayuntamiento"); });

test("Alojamiento y Salud tienen sección", () => { assert.equal(seccionDesdeHash("#/alojamiento"), "alojamiento"); assert.equal(seccionDesdeHash("#/salud"), "salud"); });

test("Patrocinadores tiene sección", () => { assert.equal(seccionDesdeHash("#/patrocinadores"), "patrocinadores"); });
