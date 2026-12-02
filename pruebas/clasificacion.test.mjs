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

test("clasificación por equipos: suma de los mejores N de cada país; los equipos incompletos van detrás", async () => {
  const { clasificarEquipos } = await import("../js/clasificacion.js");
  const d = datos();
  d.disciplinas[0].equipoCuentan = 2;
  d.binomios.push(
    { id: "b4", disciplinaId: "igp", dorsal: 4, pais: "ES", guia: "G4", perro: "P4", categoria: "IGP 3" },
    { id: "b5", disciplinaId: "igp", dorsal: 5, pais: "ES", guia: "G5", perro: "P5", categoria: "IGP 3" },
    { id: "b6", disciplinaId: "igp", dorsal: 6, pais: "FR", guia: "G6", perro: "P6", categoria: "IGP 3" },
  );
  d.salidas.push({ id: "s4", disciplinaId: "igp", binomioId: "b4" }, { id: "s5", disciplinaId: "igp", binomioId: "b5" }, { id: "s6", disciplinaId: "igp", binomioId: "b6" });
  d.calificaciones.push({ salidaId: "s4", total: 250 }, { salidaId: "s5", total: 290 }, { salidaId: "s6", total: 200 });
  const e = clasificarEquipos("igp", null, d);
  // ES: mejores 2 de (280, 250, 290) = 570 · FR: 295 + 200 = 495 · DE: solo 1 (280) → incompleto, al final
  assert.deepEqual(e.map((x) => [x.puesto, x.pais, x.total, x.completo]), [[1, "ES", 570, true], [2, "FR", 495, true], [3, "DE", 280, false]]);
  assert.deepEqual(e[0].cuentan.map((f) => f.binomio.id), ["b5", "b1"]);
});

test("por equipos en Agility gana la menor penalización y por defecto cuentan 3", async () => {
  const { clasificarEquipos } = await import("../js/clasificacion.js");
  const d = { disciplinas: [{ id: "ag", tipo: "Agility", categorias: [] }],
    binomios: [1, 2, 3, 4, 5, 6].map((n) => ({ id: `b${n}`, disciplinaId: "ag", dorsal: n, pais: n <= 3 ? "ES" : "FR" })),
    salidas: [1, 2, 3, 4, 5, 6].map((n) => ({ id: `s${n}`, disciplinaId: "ag", binomioId: `b${n}` })),
    calificaciones: [{ salidaId: "s1", total: 5 }, { salidaId: "s2", total: 10 }, { salidaId: "s3", total: 0 }, { salidaId: "s4", total: 0 }, { salidaId: "s5", total: 0 }, { salidaId: "s6", total: 20 }] };
  const e = clasificarEquipos("ag", null, d);
  assert.deepEqual(e.map((x) => [x.puesto, x.pais, x.total]), [[1, "ES", 15], [2, "FR", 20]]);
});
