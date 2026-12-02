import { test } from "node:test";
import assert from "node:assert/strict";
import { clasificar } from "../js/clasificacion.js";

const datos = () => ({
  disciplinas: [{ id: "igp", nombre: "IGP", tipo: "IGP", categorias: ["IGP 3"] }],
  binomios: [
    { id: "b1", disciplinaId: "igp", dorsal: 1, pais: "ES", guia: "Guía Ejemplo 1", perro: "Perro Ejemplo 1", categoria: "IGP 3" },
    { id: "b2", disciplinaId: "igp", dorsal: 2, pais: "FR", guia: "Guía Ejemplo 2", perro: "Perro Ejemplo 2", categoria: "IGP 3" },
    { id: "b3", disciplinaId: "igp", dorsal: 3, pais: "DE", guia: "Guía Ejemplo 3", perro: "Perro Ejemplo 3", categoria: "IGP 2" },
  ],
  salidas: [
    { id: "s1", disciplinaId: "igp", binomioId: "b1", estado: "terminado" },
    { id: "s2", disciplinaId: "igp", binomioId: "b2", estado: "terminado" },
    { id: "s3", disciplinaId: "igp", binomioId: "b3", estado: "terminado" },
  ],
  calificaciones: [
    { salidaId: "s1", total: 280, detalle: {} },
    { salidaId: "s2", total: 295, detalle: {} },
    { salidaId: "s3", total: 280, detalle: {} },
  ],
});

test("ordena por total descendente y los empates comparten puesto", () => {
  const c = clasificar("igp", null, datos());
  assert.deepEqual(c.map((x) => [x.puesto, x.binomio.id, x.total]), [[1, "b2", 295], [2, "b1", 280], [2, "b3", 280]]);
});

test("filtra por categoría", () => {
  const c = clasificar("igp", "IGP 2", datos());
  assert.deepEqual(c.map((x) => [x.puesto, x.binomio.id]), [[1, "b3"]]);
});

test("sin calificaciones devuelve una lista vacía", () => {
  const d = datos();
  d.calificaciones = [];
  assert.deepEqual(clasificar("igp", null, d), []);
});

test("varias calificaciones del mismo binomio (varias fases) se suman en una sola fila", () => {
  const d = datos();
  d.salidas.push({ id: "s1b", disciplinaId: "igp", binomioId: "b1", estado: "terminado" });
  d.calificaciones.push({ salidaId: "s1b", total: 20, detalle: {} });
  const c = clasificar("igp", null, d);
  assert.deepEqual(c.map((x) => [x.puesto, x.binomio.id, x.total]), [[1, "b1", 300], [2, "b2", 295], [3, "b3", 280]]);
});

test("en Agility (penalización) gana el total más bajo", () => {
  const d = datos();
  d.disciplinas[0].tipo = "Agility";
  const c = clasificar("igp", null, d);
  assert.deepEqual(c.map((x) => [x.puesto, x.binomio.id, x.total]), [[1, "b1", 280], [1, "b3", 280], [3, "b2", 295]]);
});
