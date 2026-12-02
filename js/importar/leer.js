// Lectura de las dos plantillas de Excel (ENCARGO §5). Recibe las filas que da SheetJS
// (sheet_to_json con defval "") y devuelve filas normalizadas y errores con su número de fila.

export const DISCIPLINAS = { igp: "IGP", mondioring: "Mondioring", agility: "Agility", obediencia: "Obediencia", canicross: "Canicross", belleza: "Belleza" };

const COLUMNAS_PARTICIPANTES = ["País", "Disciplina", "Categoría o grado", "Guía", "Perro", "Variedad", "Dorsal"];
const COLUMNAS_SORTEO = ["Disciplina", "Categoría o grado", "Fase o manga", "Día", "Campo", "Orden de salida", "Hora prevista", "Dorsal"];
const GUIA_EJEMPLO = "nombre apellido apellido";

export function normalizarCabecera(texto) {
  return String(texto ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

const limpio = (v) => String(v ?? "").replace(/\s+/g, " ").trim();

export function paisACodigo(texto, nombres) {
  const t = normalizarCabecera(texto);
  if (!t) return null;
  if (/^[a-z]{2}$/.test(t) && nombres[t.toUpperCase()]) return t.toUpperCase();
  for (const [codigo, nombre] of Object.entries(nombres)) if (normalizarCabecera(nombre) === t) return codigo;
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
    if (valor < 0 || valor >= 1) return null;
    const minutos = Math.round(valor * 24 * 60);
    return `${dosCifras(Math.floor(minutos / 60) % 24)}:${dosCifras(minutos % 60)}`;
  }
  const m = limpio(valor).match(/^(\d{1,2})[:.h](\d{1,2})$/);
  if (!m) return null;
  const h = Number(m[1]), mi = Number(m[2]);
  if (h > 23 || mi > 59) return null;
  return `${dosCifras(h)}:${dosCifras(mi)}`;
}

export function aDia(valor) {
  if (valor instanceof Date) return valor.toISOString().slice(0, 10);
  if (typeof valor === "number") {
    // Número de serie de Excel (días desde 1899-12-30)
    const ms = Math.round((valor - 25569) * 86400 * 1000);
    return new Date(ms).toISOString().slice(0, 10);
  }
  const t = limpio(valor);
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return t;
  m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (m) return `${m[3]}-${dosCifras(m[2])}-${dosCifras(m[1])}`;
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
  const filas = [];
  const errores = [];
  hoja.forEach((h, i) => {
    const fila = i + 2; // la fila 1 es la cabecera
    const v = (c) => h[mapa[c]];
    const guia = limpio(v("Guía"));
    if (!guia && !limpio(v("Perro")) && !limpio(v("Dorsal"))) return; // fila vacía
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
    if (problemas.length) { errores.push({ fila, mensaje: problemas.join("; ") }); return; }
    filas.push({ fila, pais, disciplinaId: disc, categoria: limpio(v("Categoría o grado")) || null, guia, perro: limpio(v("Perro")), variedad: limpio(v("Variedad")) || null, dorsal });
  });
  return { filas, errores };
}

export function leerSorteo(hoja) {
  const { mapa, faltan } = mapearColumnas(hoja, COLUMNAS_SORTEO);
  if (faltan.length) return { filas: [], errores: errorColumnas(faltan) };
  const filas = [];
  const errores = [];
  hoja.forEach((h, i) => {
    const fila = i + 2;
    const v = (c) => h[mapa[c]];
    if (!limpio(v("Dorsal")) && !limpio(v("Día")) && !limpio(v("Hora prevista"))) return;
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
