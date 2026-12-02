import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { revisar, excelDesdeDatos } from "../js/importar/revisar.js";

const ejemplo = () => JSON.parse(readFileSync(new URL("../datos/ejemplo/nacionales-2027.json", import.meta.url), "utf8"));

test("el mismo Excel que los datos actuales deja todo igual", () => {
  const d = ejemplo();
  const r = revisar(excelDesdeDatos(d), d);
  assert.deepEqual(r.errores, []);
  assert.equal(r.binomios.crear.length, 0);
  assert.equal(r.binomios.cambiar.length, 0);
  assert.equal(r.binomios.igual.length, d.binomios.length);
  assert.equal(r.salidas.igual.length, d.salidas.length);
  assert.deepEqual(r.resumen, { crear: 0, cambiar: 0, igual: d.binomios.length + d.salidas.length, errores: 0 });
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
