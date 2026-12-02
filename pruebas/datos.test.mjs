import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validarDatos, cargarDatos, normalizarDatos } from "../js/datos.js";

const ejemplo = () => JSON.parse(readFileSync(new URL("../datos/ejemplo/nacionales-2027.json", import.meta.url), "utf8"));

test("los datos de ejemplo son válidos", () => {
  assert.deepEqual(validarDatos(ejemplo()), []);
});

test("un dorsal repetido en la misma disciplina es un error", () => {
  const d = ejemplo();
  const igp = d.binomios.filter((b) => b.disciplinaId === "igp");
  igp[1].dorsal = igp[0].dorsal;
  const errores = validarDatos(d);
  assert.ok(errores.some((e) => e.toLowerCase().includes("dorsal")), errores.join("\n"));
});

test("una salida con binomio inexistente se señala con su id", () => {
  const d = ejemplo();
  d.salidas[0].binomioId = "no-existe";
  const errores = validarDatos(d);
  assert.ok(errores.some((e) => e.includes(d.salidas[0].id)), errores.join("\n"));
});

test("hay al menos cuatro campos y al menos diez binomios por disciplina", () => {
  const d = ejemplo();
  assert.ok(d.campos.length >= 4);
  for (const disc of d.disciplinas.filter((x) => x.campoId && !["obediencia", "canicross"].includes(x.id))) {
    const n = d.binomios.filter((b) => b.disciplinaId === disc.id).length;
    assert.ok(n >= 10, `${disc.id} tiene ${n}`);
  }
});

test("todos los guías y perros son claramente de ejemplo", () => {
  for (const b of ejemplo().binomios) {
    assert.match(b.guia, /Ejemplo/);
    assert.match(b.perro, /Ejemplo/);
  }
});

test("cargarDatos devuelve los datos del cargador", async () => {
  const d = await cargarDatos("datos/ejemplo/nacionales-2027.json", async () => ejemplo());
  assert.equal(d.campeonato.id, "nacionales-2027");
});

test("normalizarDatos rellena las listas que falten y cargarDatos la aplica", async () => {
  const d = normalizarDatos({ campeonato: { id: "x" } });
  for (const k of ["disciplinas", "campos", "binomios", "salidas", "calificaciones", "actividades", "puntos", "enlaces", "avisos"]) assert.deepEqual(d[k], []);
  const c = await cargarDatos("x", async () => ({ campeonato: { id: "x" }, disciplinas: [{ id: "igp" }] }));
  assert.deepEqual(c.avisos, []);
  assert.deepEqual(c.disciplinas[0].categorias, []);
});
