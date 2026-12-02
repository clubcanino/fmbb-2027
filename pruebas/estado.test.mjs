import { test } from "node:test";
import assert from "node:assert/strict";
import { estadoCampo, ordenDelDia, horaRealEstimada, minutosEntre } from "../js/estado.js";

const base = () => ({
  campeonato: { id: "x", desde: "2027-02-19", hasta: "2027-02-21" },
  disciplinas: [{ id: "igp", nombre: "IGP", tipo: "IGP", campoId: "estadio", categorias: [] }, { id: "ag", nombre: "Agility", tipo: "Agility", campoId: "campo2", categorias: [] }],
  campos: [{ id: "estadio", nombre: "Estadio", x: 0, y: 0 }, { id: "campo2", nombre: "Campo 2", x: 0, y: 0 }],
  binomios: [
    { id: "b1", disciplinaId: "igp", dorsal: 1, pais: "ES", guia: "Guía Ejemplo 1", perro: "Perro Ejemplo 1" },
    { id: "b2", disciplinaId: "igp", dorsal: 2, pais: "FR", guia: "Guía Ejemplo 2", perro: "Perro Ejemplo 2" },
    { id: "b3", disciplinaId: "igp", dorsal: 3, pais: "DE", guia: "Guía Ejemplo 3", perro: "Perro Ejemplo 3" },
    { id: "b9", disciplinaId: "ag", dorsal: 1, pais: "ES", guia: "Guía Ejemplo 9", perro: "Perro Ejemplo 9" },
  ],
  salidas: [],
  calificaciones: [],
});
const salida = (extra) => ({ id: "s", disciplinaId: "igp", binomioId: "b1", fase: "B", dia: "2027-02-20", campoId: "estadio", orden: 1, horaPrevista: "09:00", estado: "pendiente", horaEntrada: null, horaSalida: null, ...extra });
const ahora = new Date("2027-02-20T09:50:00+01:00");

test("retraso real: en pista a las 09:35 con hora prevista 09:20 son 15 minutos", () => {
  const d = base();
  d.salidas = [
    salida({ id: "s1", orden: 1, horaPrevista: "09:00", estado: "terminado", horaEntrada: "2027-02-20T09:02:00+01:00", horaSalida: "2027-02-20T09:18:00+01:00" }),
    salida({ id: "s2", binomioId: "b2", orden: 2, horaPrevista: "09:20", estado: "enPista", horaEntrada: "2027-02-20T09:35:00+01:00" }),
    salida({ id: "s3", binomioId: "b3", orden: 3, horaPrevista: "09:40" }),
  ];
  const e = estadoCampo("estadio", d, ahora);
  assert.equal(e.enPista.id, "s2");
  assert.equal(e.enPista.binomio.guia, "Guía Ejemplo 2");
  assert.equal(e.siguiente.id, "s3");
  assert.equal(e.retrasoMin, 15);
  assert.equal(e.estimado, false);
  assert.equal(e.sinActividad, false);
  assert.equal(e.pendientes, 1);
});

test("un campo sin salidas hoy no tiene actividad y no falla", () => {
  const d = base();
  d.salidas = [salida({ id: "s1", dia: "2027-02-19", estado: "terminado" })];
  const e = estadoCampo("estadio", d, ahora);
  assert.equal(e.sinActividad, true);
  assert.equal(e.enPista, null);
  assert.equal(e.siguiente, null);
  assert.equal(e.retrasoMin, 0);
});

test("sin ninguna acción hoy el estado es estimado y el siguiente es el de orden 1", () => {
  const d = base();
  d.salidas = [salida({ id: "s2", binomioId: "b2", orden: 2, horaPrevista: "09:20" }), salida({ id: "s1", orden: 1, horaPrevista: "09:00" })];
  const e = estadoCampo("estadio", d, ahora);
  assert.equal(e.estimado, true);
  assert.equal(e.retrasoMin, 0);
  assert.equal(e.enPista, null);
  assert.equal(e.siguiente.id, "s1");
  assert.equal(e.pendientes, 2);
});

test("ordenDelDia ignora otras disciplinas y otros días y ordena por orden", () => {
  const d = base();
  d.salidas = [
    salida({ id: "s2", binomioId: "b2", orden: 2 }),
    salida({ id: "s1", orden: 1 }),
    salida({ id: "otro-dia", dia: "2027-02-19", orden: 1 }),
    salida({ id: "otra-disc", disciplinaId: "ag", binomioId: "b9", campoId: "campo2", orden: 1 }),
  ];
  assert.deepEqual(ordenDelDia("igp", "2027-02-20", d).map((s) => s.id), ["s1", "s2"]);
  assert.equal(ordenDelDia("igp", "2027-02-20", d)[0].binomio.dorsal, 1);
});

test("horaRealEstimada suma el retraso a la hora prevista del mismo día", () => {
  const h = horaRealEstimada(salida({ horaPrevista: "10:00" }), 25);
  assert.equal(h.toISOString(), "2027-02-20T09:25:00.000Z"); // 10:25 hora de España, sea cual sea la zona del ordenador
});

test("a las 00:30 hora de España el día del campo es el nuevo, aunque en UTC sea el anterior", () => {
  const d = base();
  d.salidas = [salida({ id: "s1", dia: "2027-02-20", horaPrevista: "09:00" })];
  const e = estadoCampo("estadio", d, new Date("2027-02-19T23:30:00Z"));
  assert.equal(e.dia, "2027-02-20");
  assert.equal(e.sinActividad, false);
});

test("minutosEntre mide la diferencia entre la hora prevista y una fecha real", () => {
  assert.equal(minutosEntre("09:20", "2027-02-20", new Date("2027-02-20T09:35:00+01:00")), 15);
  assert.equal(minutosEntre("09:20", "2027-02-20", new Date("2027-02-20T09:10:00+01:00")), -10);
});

test("el retraso declarado por el operador se suma al real, y un retraso negativo no baja de cero", () => {
  const d = base();
  d.salidas = [
    salida({ id: "s1", orden: 1, horaPrevista: "09:00", estado: "enPista", horaEntrada: "2027-02-20T09:10:00+01:00" }),
    salida({ id: "s2", binomioId: "b2", orden: 2, horaPrevista: "09:20" }),
  ];
  d.estadosCampo = [{ campoId: "estadio", dia: "2027-02-20", retrasoMin: 15, pausaHasta: null }];
  assert.equal(estadoCampo("estadio", d, ahora).retrasoMin, 25);
  d.estadosCampo[0].retrasoMin = -30;
  assert.equal(estadoCampo("estadio", d, ahora).retrasoMin, 0);
});

test("una pausa vigente aparece y retrasa al siguiente; una pausa pasada no cuenta", () => {
  const d = base();
  d.salidas = [salida({ id: "s1", orden: 1, horaPrevista: "09:40" })];
  d.estadosCampo = [{ campoId: "estadio", dia: "2027-02-20", retrasoMin: 0, pausaHasta: "2027-02-20T10:30:00+01:00" }];
  const e = estadoCampo("estadio", d, ahora);
  assert.equal(e.pausaHasta, "2027-02-20T10:30:00+01:00");
  assert.ok(horaRealEstimada(e.siguiente, e.retrasoMin, e).getTime() >= Date.parse("2027-02-20T10:30:00+01:00"), "el siguiente no sale antes de que acabe la pausa");
  d.estadosCampo[0].pausaHasta = "2027-02-20T09:30:00+01:00"; // ya pasada
  assert.equal(estadoCampo("estadio", d, ahora).pausaHasta, null);
});

test("estadoCampo acepta un día concreto (el panel del operador mira el día del sorteo, no el de hoy)", () => {
  const d = base();
  d.salidas = [salida({ id: "s1", dia: "2027-02-21", orden: 1, horaPrevista: "09:00" })];
  d.estadosCampo = [{ campoId: "estadio", dia: "2027-02-21", retrasoMin: 7, pausaHasta: "2027-02-21T10:00:00+01:00" }];
  const e = estadoCampo("estadio", d, new Date("2027-02-20T09:50:00+01:00"), "2027-02-21");
  assert.equal(e.dia, "2027-02-21");
  assert.equal(e.siguiente.id, "s1");
  assert.equal(e.retrasoMin, 7);
  assert.equal(e.pausaHasta, "2027-02-21T10:00:00+01:00");
});
