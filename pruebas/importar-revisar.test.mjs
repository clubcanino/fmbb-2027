import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { revisar, excelDesdeDatos, aplicarPlan, planAJson } from "../js/importar/revisar.js";

const ejemplo = () => JSON.parse(readFileSync(new URL("../datos/ejemplo/nacionales-2027.json", import.meta.url), "utf8"));

test("el mismo Excel que los datos actuales deja todo igual", () => {
  const d = ejemplo();
  const r = revisar(excelDesdeDatos(d), d);
  assert.deepEqual(r.errores, []);
  assert.equal(r.binomios.crear.length, 0);
  assert.equal(r.binomios.cambiar.length, 0);
  assert.equal(r.binomios.igual.length, d.binomios.length);
  assert.equal(r.salidas.igual.length, d.salidas.length);
  assert.deepEqual(r.resumen, { crear: 0, cambiar: 0, igual: d.binomios.length + d.salidas.length, errores: 0, avisos: 0, ausentes: 0 });
});

test("cambiar el nombre de un perro es un cambio con el campo señalado", () => {
  const d = ejemplo();
  const x = excelDesdeDatos(d);
  x.participantes[0].perro = "Otro Perro Ejemplo";
  const r = revisar(x, d);
  assert.equal(r.binomios.cambiar.length, 1);
  assert.deepEqual(r.binomios.cambiar[0].campos, ["perro"]);
  assert.equal(r.binomios.cambiar[0].despues.perro, "Otro Perro Ejemplo");
});

test("un dorsal nuevo se crea y su salida también", () => {
  const d = ejemplo();
  const x = excelDesdeDatos(d);
  x.participantes.push({ fila: 50, pais: "PT", disciplinaId: "igp", categoria: "IGP 3", guia: "Guía Nueva", perro: "Perro Nuevo", variedad: "Malinois", dorsal: 99 });
  x.sorteo.push({ fila: 150, disciplinaId: "igp", categoria: "IGP 3", fase: "B", dia: "2027-02-19", campo: "Estadio", orden: 13, horaPrevista: "13:00", dorsal: 99 });
  const r = revisar(x, d);
  assert.equal(r.binomios.crear.length, 1);
  assert.equal(r.salidas.crear.length, 1);
  assert.deepEqual(r.errores, []);
});

test("un sorteo con dorsal inexistente y un campo desconocido son errores con su fila", () => {
  const d = ejemplo();
  const x = excelDesdeDatos(d);
  x.sorteo.push({ fila: 150, disciplinaId: "igp", categoria: null, fase: "B", dia: "2027-02-19", campo: "Estadio", orden: 14, horaPrevista: "13:20", dorsal: 77 });
  x.sorteo.push({ fila: 151, disciplinaId: "igp", categoria: null, fase: "B", dia: "2027-02-19", campo: "Estadio Principal", orden: 15, horaPrevista: "13:40", dorsal: 1 });
  const r = revisar(x, d);
  assert.deepEqual(r.errores.map((e) => [e.origen, e.fila]), [["sorteo", 150], ["sorteo", 151]]);
  assert.match(r.errores[0].mensaje, /dorsal 77/);
  assert.match(r.errores[1].mensaje, /Estadio Principal/);
});

test("mover una salida de día es un cambio, no un duplicado", () => {
  const d = ejemplo();
  const x = excelDesdeDatos(d);
  x.sorteo[0].dia = "2027-02-21";
  const r = revisar(x, d);
  assert.equal(r.salidas.crear.length, 0);
  assert.equal(r.salidas.cambiar.length, 1);
  assert.deepEqual(r.salidas.cambiar[0].campos, ["dia"]);
  const r2 = revisar(excelDesdeDatos(aplicarPlan(r, d)), d);
  assert.equal(r2.salidas.cambiar.length, 1, "aplicarPlan aplica el cambio de día");
});

test("una categoría del sorteo distinta de la de participantes es un aviso, no un cambio", () => {
  const d = ejemplo();
  const x = excelDesdeDatos(d);
  x.sorteo[0].categoria = "IGP3";
  const r = revisar(x, d);
  assert.equal(r.salidas.cambiar.length, 0);
  assert.equal(r.avisos.length, 1);
  assert.equal(r.avisos[0].fila, x.sorteo[0].fila);
});

test("una salida fuera de las fechas del campeonato es un error", () => {
  const d = ejemplo();
  const x = excelDesdeDatos(d);
  x.sorteo[0].dia = "2027-03-01";
  const r = revisar(x, d);
  assert.equal(r.errores.length, 1);
  assert.match(r.errores[0].mensaje, /2027-03-01/);
});

test("lo que está en la app y no viene en el Excel se lista como ausente y no se borra", () => {
  const d = ejemplo();
  const x = excelDesdeDatos(d);
  const quitado = x.participantes.pop();
  x.sorteo = x.sorteo.filter((s) => !(s.disciplinaId === quitado.disciplinaId && s.dorsal === quitado.dorsal));
  const r = revisar(x, d);
  assert.equal(r.binomios.ausentes.length, 1);
  assert.ok(r.salidas.ausentes.length >= 1);
  const despues = aplicarPlan(r, d);
  assert.equal(despues.binomios.length, d.binomios.length);
});

test("aplicarPlan no repite ids aunque haya huecos", () => {
  const d = ejemplo();
  d.binomios = d.binomios.filter((b) => b.id !== "b010");
  d.salidas = d.salidas.filter((s) => s.binomioId !== "b010");
  const x = excelDesdeDatos(d);
  x.participantes.push({ fila: 50, pais: "PT", disciplinaId: "igp", categoria: "IGP 3", guia: "Guía Nueva", perro: "Perro Nuevo", variedad: null, dorsal: 99 });
  const despues = aplicarPlan(revisar(x, d), d);
  assert.equal(new Set(despues.binomios.map((b) => b.id)).size, despues.binomios.length);
});

test("un dorsal repetido dentro del Excel es error en la segunda fila", () => {
  const d = ejemplo();
  const x = excelDesdeDatos(d);
  x.participantes.push({ ...x.participantes[0], fila: 60, guia: "Guía Repetida" });
  const r = revisar(x, d);
  assert.deepEqual(r.errores.map((e) => [e.origen, e.fila]), [["participantes", 60]]);
});

test("los errores de lectura que lleguen se conservan con su origen", () => {
  const d = ejemplo();
  const x = excelDesdeDatos(d);
  x.erroresLectura = { participantes: [{ fila: 7, mensaje: "país desconocido" }], sorteo: [] };
  const r = revisar(x, d);
  assert.deepEqual(r.errores, [{ origen: "participantes", fila: 7, mensaje: "país desconocido" }]);
});

test("planAJson lleva a Supabase solo lo que se crea o cambia, con la forma de importar()", () => {
  const d = ejemplo();
  const x = excelDesdeDatos(d);
  x.participantes[0].perro = "Perro Cambiado";
  x.participantes.push({ fila: 50, pais: "PT", disciplinaId: "igp", categoria: "IGP 3", guia: "Guía Nueva", perro: "Perro Nuevo", variedad: null, dorsal: 99 });
  x.sorteo.push({ fila: 150, disciplinaId: "igp", categoria: "IGP 3", fase: "B", dia: "2027-02-19", campo: "Estadio", orden: 13, horaPrevista: "13:00", dorsal: 99 });
  const j = planAJson(revisar(x, d));
  assert.equal(j.binomios.length, 2);
  assert.deepEqual(Object.keys(j.binomios[0]).sort(), ["categoria", "correo", "disciplinaId", "dorsal", "guia", "pais", "perro", "variedad"]);
  assert.equal(j.salidas.length, 1);
  assert.deepEqual(j.salidas[0], { disciplinaId: "igp", dorsal: 99, fase: "B", dia: "2027-02-19", campoId: "estadio", orden: 13, horaPrevista: "13:00" });
});

test("un correo nuevo o cambiado cuenta como cambio del binomio y viaja en el JSON de publicación", async () => {
  const { revisar, planAJson } = await import("../js/importar/revisar.js");
  const datos = { binomios: [{ id: "x1", disciplinaId: "igp", dorsal: 1, pais: "ES", guia: "G", perro: "P", variedad: null, categoria: null }], salidas: [], disciplinas: [{ id: "igp" }], campos: [] };
  const plan = revisar({ participantes: [{ fila: 2, pais: "ES", disciplinaId: "igp", categoria: null, guia: "G", perro: "P", variedad: null, dorsal: 1, correo: "g@example.org" }], sorteo: [], erroresLectura: { participantes: [], sorteo: [] } }, datos);
  assert.equal(plan.binomios.cambiar.length, 1);
  assert.deepEqual(plan.binomios.cambiar[0].campos, ["correo"]);
  assert.equal(planAJson(plan).binomios[0].correo, "g@example.org");
});
