import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { crearSeguimiento, agenda } from "../js/seguimiento.js";

const ejemplo = () => JSON.parse(readFileSync(new URL("../datos/ejemplo/nacionales-2027.json", import.meta.url), "utf8"));
function almacenFalso() { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; }
const ahora = new Date("2027-02-20T09:50:00+01:00");

test("seguir y dejar de seguir se guarda en el almacén", () => {
  const sg = crearSeguimiento(almacenFalso());
  assert.equal(sg.sigue("binomios", "b001"), false);
  assert.equal(sg.alternar("binomios", "b001"), true);
  assert.equal(sg.sigue("binomios", "b001"), true);
  sg.alternar("paises", "FR");
  assert.deepEqual(sg.seguidos(), { binomios: ["b001"], paises: ["FR"], disciplinas: [] });
  assert.equal(sg.alternar("binomios", "b001"), false);
  assert.equal(sg.sigue("binomios", "b001"), false);
});

test("sin almacén disponible no revienta: seguir devuelve false y la lista queda vacía", () => {
  const sg = crearSeguimiento(null);
  assert.equal(sg.alternar("binomios", "b001"), false);
  assert.deepEqual(sg.seguidos(), { binomios: [], paises: [], disciplinas: [] });
});

test("la agenda junta binomio y país sin duplicar y ordena por hora estimada", () => {
  const d = ejemplo();
  const b = d.binomios.find((x) => x.disciplinaId === "igp" && x.pais === "FR");
  const a = agenda(d, { binomios: [b.id], paises: ["FR"], disciplinas: [] }, ahora);
  const deB = a.filter((e) => e.binomio.id === b.id);
  assert.ok(deB.length >= 1);
  assert.deepEqual(deB[0].porQue.sort(), ["binomio", "pais"]);
  for (let i = 1; i < a.length; i++) assert.ok(a[i - 1].horaEstimada <= a[i].horaEstimada, "desordenada");
  assert.ok(a.every((e) => ["pendiente", "enPista"].includes(e.salida.estado)));
});

test("un binomio con fases en varios días da una entrada por fase, en orden de día", () => {
  const d = ejemplo();
  const b = d.binomios.find((x) => x.disciplinaId === "igp");
  for (const s of d.salidas) if (s.binomioId === b.id) { s.estado = "pendiente"; s.horaEntrada = null; s.horaSalida = null; }
  const a = agenda(d, { binomios: [b.id], paises: [], disciplinas: [] }, new Date("2027-02-18T08:00:00+01:00"));
  assert.deepEqual(a.map((e) => e.salida.fase), ["A", "B", "C"]);
  assert.ok(a[0].salida.dia < a[2].salida.dia);
});

test("en pista sale primero y con cero por delante; una pausa retrasa la hora estimada", () => {
  const d = ejemplo();
  const enPista = d.salidas.find((s) => s.estado === "enPista");
  const a = agenda(d, { binomios: [], paises: [], disciplinas: [enPista.disciplinaId] }, ahora);
  assert.equal(a[0].salida.id, enPista.id);
  assert.equal(a[0].pendientesDelante, 0);
  d.estadosCampo = [{ campoId: enPista.campoId, dia: enPista.dia, retrasoMin: 0, pausaHasta: "2027-02-20T12:00:00+01:00" }];
  const a2 = agenda(d, { binomios: [], paises: [], disciplinas: [enPista.disciplinaId] }, ahora);
  const siguiente = a2.find((e) => e.salida.estado === "pendiente");
  assert.ok(siguiente.horaEstimada.getTime() >= Date.parse("2027-02-20T12:00:00+01:00"));
});
