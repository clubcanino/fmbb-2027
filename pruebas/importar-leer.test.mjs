import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { normalizarCabecera, paisACodigo, aHora, aDia, leerParticipantes, leerSorteo, hojaDesdeLibro } from "../js/importar/leer.js";

// SheetJS es un UMD: en Node (proyecto ESM) se carga evaluándolo con un module falso.
const codigoXlsx = readFileSync(new URL("../vendor/xlsx.full.min.js", import.meta.url), "utf8");
const moduloXlsx = { exports: {} };
new Function("module", "exports", codigoXlsx)(moduloXlsx, moduloXlsx.exports);
const XLSX = moduloXlsx.exports;
const nombres = JSON.parse(readFileSync(new URL("../idiomas/es.json", import.meta.url), "utf8")).pais;
const recurso = (f) => new URL(`./recursos/${f}`, import.meta.url);

before(() => {
  // Participantes: cabeceras con mayúsculas y espacios raros, fila de ejemplo, 3 válidas y 1 con disciplina mala
  const p = XLSX.utils.aoa_to_sheet([
    ["PAÍS ", " disciplina", "Categoría o grado", "Guía", "Perro", "Variedad", "Dorsal"],
    ["España", "IGP", "IGP 3", "Nombre Apellido Apellido", "Nombre del perro con afijo", "Malinois", 27],
    ["España", "IGP", "IGP 3", "Guía Prueba 1", "Perro Prueba 1", "Malinois", 1],
    ["francia", "igp", "IGP 3", "Guía Prueba 2", "Perro Prueba 2", "Tervueren", "2"],
    ["DE", "Agility", "Large", "Guía Prueba 3", "Perro Prueba 3", "Malinois", 1],
    ["España", "Fútbol", "", "Guía Prueba 4", "Perro Prueba 4", "", 9],
  ]);
  // Dos filas vacías antes de la última, para comprobar la numeración real de filas
  XLSX.utils.sheet_add_aoa(p, [[], [], ["Bélgica", "IGP", "IGP 3", "Guía Prueba 5", "Perro Prueba 5", "Malinois", 5]], { origin: -1 });
  const lp = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(lp, p, "Participantes");
  writeFileSync(recurso("participantes-prueba.xlsx"), XLSX.write(lp, { type: "buffer", bookType: "xlsx" }));
  // Sorteo: día como número de serie y hora como fracción de día
  const s = XLSX.utils.aoa_to_sheet([
    ["Disciplina", "Categoría o grado", "Fase o manga", "Día", "Campo", "Orden de salida", "Hora prevista", "Dorsal"],
    ["IGP", "IGP 3", "B", "2027-02-20", "Estadio", "1", "09:00", "27"], // fila de ejemplo de la plantilla
    ["IGP", "IGP 3", "B", 46437, "Estadio", 1, 0.395833, 1],
    ["IGP", "IGP 3", "B", "2027-02-19", "Estadio", 2, "9:50", 2],
  ]);
  const ls = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(ls, s, "Sorteo");
  writeFileSync(recurso("sorteo-prueba.xlsx"), XLSX.write(ls, { type: "buffer", bookType: "xlsx" }));
});

const leerLibro = (f) => XLSX.read(readFileSync(recurso(f)), { type: "buffer" });

test("normaliza cabeceras: minúsculas, sin tildes ni espacios sobrantes", () => {
  assert.equal(normalizarCabecera(" Categoría  o grado "), "categoria o grado");
  assert.equal(normalizarCabecera("PAÍS "), "pais");
});

test("país: nombre en español o código ISO-2", () => {
  assert.equal(paisACodigo("españa", nombres), "ES");
  assert.equal(paisACodigo("Francia", nombres), "FR");
  assert.equal(paisACodigo("de", nombres), "DE");
  assert.equal(paisACodigo("Narnia", nombres), null);
  assert.equal(paisACodigo("Germany", nombres), "DE", "nombre en inglés");
  assert.equal(paisACodigo("Belgique", nombres), "BE", "nombre en francés");
  assert.equal(paisACodigo("BEL", nombres), "BE", "código de tres letras");
  assert.equal(paisACodigo("Holanda", nombres), "NL", "alias");
  assert.equal(paisACodigo("Noruega", nombres), "NO", "país que no estaba");
  assert.equal(paisACodigo("UK", nombres), "GB");
});

test("horas y días de Excel", () => {
  assert.equal(aHora(0.395833), "09:30");
  assert.equal(aHora("9:5"), "09:05");
  assert.equal(aHora("25:00"), null);
  assert.equal(aDia(46437), "2027-02-19");
  assert.equal(aDia("2027-02-19"), "2027-02-19");
  assert.equal(aDia("19/02/2027"), "2027-02-19");
  assert.equal(aDia("ayer"), null);
  assert.equal(aDia(20), null, "un número pequeño no es una fecha de Excel");
  assert.equal(aDia("2027-13-45"), null);
  assert.equal(aDia("31/02/2027"), null);
  assert.equal(aHora(46437.375), "09:00", "fecha y hora juntas en la celda");
});

test("lee participantes: ignora la fila de ejemplo y señala la disciplina desconocida con su fila", () => {
  const hoja = hojaDesdeLibro(leerLibro("participantes-prueba.xlsx"), "Participantes", XLSX);
  const r = leerParticipantes(hoja, nombres);
  assert.deepEqual(r.filas.map((f) => [f.fila, f.pais, f.disciplinaId, f.dorsal]), [[3, "ES", "igp", 1], [4, "FR", "igp", 2], [5, "DE", "agility", 1], [9, "BE", "igp", 5]]);
  assert.equal(r.errores.length, 1);
  assert.equal(r.errores[0].fila, 6);
  assert.match(r.errores[0].mensaje, /Fútbol/);
});

test("una fila con algún dato pero sin lo esencial se avisa, no se descarta en silencio", () => {
  const r = leerParticipantes([{ "País": "España", "Disciplina": "IGP", "Categoría o grado": "", "Guía": "", "Perro": "", "Variedad": "", "Dorsal": "" }], nombres);
  assert.equal(r.filas.length, 0);
  assert.equal(r.errores.length, 1);
});

test("si falta una columna, un solo error claro", () => {
  const r = leerParticipantes([{ "País": "España", "Guía": "x" }], nombres);
  assert.equal(r.filas.length, 0);
  assert.match(r.errores[0].mensaje, /Falta la columna «Disciplina»/);
});

test("lee el sorteo convirtiendo día y hora de Excel e ignora la fila de ejemplo", () => {
  const hoja = hojaDesdeLibro(leerLibro("sorteo-prueba.xlsx"), "Sorteo", XLSX);
  const r = leerSorteo(hoja);
  assert.deepEqual(r.errores, []);
  assert.deepEqual(r.filas.map((f) => f.fila), [3, 4]);
  assert.deepEqual(r.filas.map((f) => [f.disciplinaId, f.dia, f.horaPrevista, f.orden, f.dorsal, f.campo]), [["igp", "2027-02-19", "09:30", 1, 1, "Estadio"], ["igp", "2027-02-19", "09:50", 2, 2, "Estadio"]]);
});

test("la columna «Correo» es opcional: se lee en minúsculas y un correo mal escrito es un error de fila", () => {
  const base = { "País": "España", "Disciplina": "IGP", "Categoría o grado": "IGP 3", "Guía": "G", "Perro": "P", "Variedad": "", "Dorsal": "1" };
  const sin = leerParticipantes([base], nombres);
  assert.equal(sin.errores.length, 0);
  assert.equal(sin.filas[0].correo, null);
  const con = leerParticipantes([{ ...base, Correo: " Ana.Lopez@Example.org " }, { ...base, Dorsal: "2", Correo: "sin-arroba" }], nombres);
  assert.equal(con.filas[0].correo, "ana.lopez@example.org");
  assert.equal(con.filas.length, 1);
  assert.match(con.errores[0].mensaje, /correo/);
});
