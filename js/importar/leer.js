// Lectura de las dos plantillas de Excel (ENCARGO §5). Recibe las filas que da SheetJS
// (sheet_to_json con defval "") y devuelve filas normalizadas y errores con su número de fila.

export const DISCIPLINAS = { igp: "IGP", mondioring: "Mondioring", agility: "Agility", obediencia: "Obediencia", canicross: "Canicross", belleza: "Belleza" };

const COLUMNAS_PARTICIPANTES = ["País", "Disciplina", "Categoría o grado", "Guía", "Perro", "Variedad", "Dorsal"];
// Opcional: correo del guía (con él, el participante entra en la app y gestiona su perfil)
const COLUMNA_CORREO = "Correo";
const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const COLUMNAS_SORTEO = ["Disciplina", "Categoría o grado", "Fase o manga", "Día", "Campo", "Orden de salida", "Hora prevista", "Dorsal"];
const GUIA_EJEMPLO = "nombre apellido apellido";
// Fila 2 de datos/plantilla_sorteo.xlsx: IGP · IGP 3 · B · 2027-02-20 · Estadio · 1 · 09:00 · 27
const EJEMPLO_SORTEO = { Disciplina: "igp", "Categoría o grado": "igp 3", "Fase o manga": "b", Día: "2027-02-20", Campo: "estadio", "Orden de salida": "1", "Hora prevista": "09:00", Dorsal: "27" };

/** SheetJS se salta las filas vacías: el número real de fila viene en __rowNum__ (base 0). */
function numeroFila(h, i) {
  return typeof h.__rowNum__ === "number" ? h.__rowNum__ + 1 : i + 2;
}

function esFilaEjemploSorteo(v) {
  return Object.entries(EJEMPLO_SORTEO).every(([c, esperado]) => {
    const valor = v(c);
    const texto = c === "Día" ? aDia(valor) : c === "Hora prevista" ? aHora(valor) : normalizarCabecera(valor);
    return texto === esperado;
  });
}

export function normalizarCabecera(texto) {
  return String(texto ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

const limpio = (v) => String(v ?? "").replace(/\s+/g, " ").trim();

import ALIAS from "../../datos/paises-alias.json" with { type: "json" };

/** Código ISO-2 a partir de un nombre (español u otros idiomas), un alias habitual o un código de 2 o 3 letras. */
export function paisACodigo(texto, nombres) {
  const t = normalizarCabecera(texto).replace(/\./g, "");
  if (!t) return null;
  if (/^[a-z]{2}$/.test(t) && nombres[t.toUpperCase()]) return t.toUpperCase();
  for (const [codigo, nombre] of Object.entries(nombres)) if (normalizarCabecera(nombre) === t) return codigo;
  for (const [codigo, lista] of Object.entries(ALIAS)) if (lista.includes(t)) return codigo;
  return null;
}

export function disciplinaId(texto) {
  const t = normalizarCabecera(texto);
  return Object.keys(DISCIPLINAS).find((id) => id === t) || null;
}

const dosCifras = (n) => String(n).padStart(2, "0");

export function aHora(valor) {
  if (valor instanceof Date) return `${dosCifras(valor.getUTCHours())}:${dosCifras(valor.getUTCMinutes())}`;
  if (typeof valor === "number") {
    if (valor < 0) return null;
    const fraccion = valor >= 1 ? valor - Math.floor(valor) : valor; // celda con fecha y hora juntas
    const minutos = Math.round(fraccion * 24 * 60);
    return `${dosCifras(Math.floor(minutos / 60) % 24)}:${dosCifras(minutos % 60)}`;
  }
  const m = limpio(valor).match(/^(\d{1,2})[:.h](\d{1,2})$/);
  if (!m) return null;
  const h = Number(m[1]), mi = Number(m[2]);
  if (h > 23 || mi > 59) return null;
  return `${dosCifras(h)}:${dosCifras(mi)}`;
}

function diaValido(a, m, d) {
  if (a < 2000 || a > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const f = new Date(Date.UTC(a, m - 1, d));
  if (f.getUTCFullYear() !== a || f.getUTCMonth() !== m - 1 || f.getUTCDate() !== d) return null; // 31/02
  return `${a}-${dosCifras(m)}-${dosCifras(d)}`;
}

export function aDia(valor) {
  if (valor instanceof Date) return valor.toISOString().slice(0, 10);
  if (typeof valor === "number") {
    // Número de serie de Excel (días desde 1899-12-30); fuera de 2000-2100 no es una fecha
    if (valor < 36526 || valor > 73415) return null;
    const f = new Date(Math.round((Math.floor(valor) - 25569) * 86400 * 1000));
    return f.toISOString().slice(0, 10);
  }
  const t = limpio(valor);
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return diaValido(Number(m[1]), Number(m[2]), Number(m[3]));
  m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (m) return diaValido(Number(m[3]), Number(m[2]), Number(m[1]));
  return null;
}

function aDorsal(valor) {
  const n = Number(limpio(valor));
  return Number.isInteger(n) && n > 0 ? n : null;
}

/** Devuelve las filas de la hoja con ese nombre (o la primera) como objetos por cabecera. */
export function hojaDesdeLibro(libro, nombre, XLSX = globalThis.XLSX) {
  const nombreHoja = libro.SheetNames.find((n) => normalizarCabecera(n) === normalizarCabecera(nombre)) || libro.SheetNames[0];
  const util = XLSX.utils;
  return util.sheet_to_json(libro.Sheets[nombreHoja], { defval: "" });
}

/** Mapea las cabeceras reales a las esperadas; devuelve {mapa, faltan}. */
function mapearColumnas(hoja, esperadas) {
  const reales = Object.keys(hoja[0] || {});
  const mapa = {};
  const faltan = [];
  for (const e of esperadas) {
    const real = reales.find((r) => normalizarCabecera(r) === normalizarCabecera(e));
    if (real === undefined) faltan.push(e); else mapa[e] = real;
  }
  return { mapa, faltan };
}

function errorColumnas(faltan) {
  return faltan.map((c) => ({ fila: 1, mensaje: `Falta la columna «${c}»` }));
}

export function leerParticipantes(hoja, nombresPais) {
  const { mapa, faltan } = mapearColumnas(hoja, COLUMNAS_PARTICIPANTES);
  if (faltan.length) return { filas: [], errores: errorColumnas(faltan) };
  const columnaCorreo = mapearColumnas(hoja, [COLUMNA_CORREO]).mapa[COLUMNA_CORREO];
  const filas = [];
  const errores = [];
  hoja.forEach((h, i) => {
    const fila = numeroFila(h, i);
    const v = (c) => h[mapa[c]];
    const guia = limpio(v("Guía"));
    if (!guia && !limpio(v("Perro")) && !limpio(v("Dorsal"))) {
      if (COLUMNAS_PARTICIPANTES.some((c) => limpio(v(c)))) errores.push({ fila, mensaje: "fila a medias: sin guía, perro ni dorsal" });
      return;
    }
    if (normalizarCabecera(guia) === GUIA_EJEMPLO) return; // fila de ejemplo de la plantilla
    const pais = paisACodigo(v("País"), nombresPais);
    const disc = disciplinaId(v("Disciplina"));
    const dorsal = aDorsal(v("Dorsal"));
    const problemas = [];
    if (!pais) problemas.push(`país «${limpio(v("País"))}» desconocido`);
    if (!disc) problemas.push(`disciplina «${limpio(v("Disciplina"))}» no es una de ${Object.values(DISCIPLINAS).join(", ")}`);
    if (!guia) problemas.push("falta el guía");
    if (!limpio(v("Perro"))) problemas.push("falta el perro");
    if (!dorsal) problemas.push(`dorsal «${limpio(v("Dorsal"))}» no es un número entero mayor que 0`);
    const correo = columnaCorreo ? limpio(h[columnaCorreo]).toLowerCase() : "";
    if (correo && !CORREO_VALIDO.test(correo)) problemas.push(`correo «${correo}» mal escrito`);
    if (problemas.length) { errores.push({ fila, mensaje: problemas.join("; ") }); return; }
    filas.push({ fila, pais, disciplinaId: disc, categoria: limpio(v("Categoría o grado")) || null, guia, perro: limpio(v("Perro")), variedad: limpio(v("Variedad")) || null, dorsal, correo: correo || null });
  });
  return { filas, errores };
}

export function leerSorteo(hoja) {
  const { mapa, faltan } = mapearColumnas(hoja, COLUMNAS_SORTEO);
  if (faltan.length) return { filas: [], errores: errorColumnas(faltan) };
  const filas = [];
  const errores = [];
  hoja.forEach((h, i) => {
    const fila = numeroFila(h, i);
    const v = (c) => h[mapa[c]];
    if (!limpio(v("Dorsal")) && !limpio(v("Día")) && !limpio(v("Hora prevista"))) {
      if (COLUMNAS_SORTEO.some((c) => limpio(v(c)))) errores.push({ fila, mensaje: "fila a medias: sin dorsal, día ni hora" });
      return;
    }
    if (esFilaEjemploSorteo(v)) return;
    const disc = disciplinaId(v("Disciplina"));
    const dia = aDia(v("Día"));
    const horaPrevista = aHora(v("Hora prevista"));
    const orden = aDorsal(v("Orden de salida"));
    const dorsal = aDorsal(v("Dorsal"));
    const campo = limpio(v("Campo"));
    const problemas = [];
    if (!disc) problemas.push(`disciplina «${limpio(v("Disciplina"))}» desconocida`);
    if (!dia) problemas.push(`día «${limpio(v("Día"))}» no es AAAA-MM-DD`);
    if (!horaPrevista) problemas.push(`hora «${limpio(v("Hora prevista"))}» no es HH:MM`);
    if (!orden) problemas.push("orden de salida no válido");
    if (!dorsal) problemas.push("dorsal no válido");
    if (!campo) problemas.push("falta el campo");
    if (problemas.length) { errores.push({ fila, mensaje: problemas.join("; ") }); return; }
    filas.push({ fila, disciplinaId: disc, categoria: limpio(v("Categoría o grado")) || null, fase: limpio(v("Fase o manga")) || "Único", dia, campo, orden, horaPrevista, dorsal });
  });
  return { filas, errores };
}
