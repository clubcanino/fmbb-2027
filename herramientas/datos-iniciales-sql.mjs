// Genera db/04_datos_iniciales.sql a partir de datos/ejemplo/nacionales-2027.json: campeonatos, disciplinas,
// campos, puntos, enlaces y actividades (sin binomios ni salidas: esos llegan por importación).
import { readFileSync, writeFileSync } from "node:fs";
const d = JSON.parse(readFileSync(new URL("../datos/ejemplo/nacionales-2027.json", import.meta.url), "utf8"));
const q = (v) => (v == null ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const j = (v) => `${q(JSON.stringify(v))}::jsonb`;
const n = (v) => (v == null ? "null" : Number(v));
const L = [];
L.push("-- App FMBB 2027 · 04 Datos iniciales (generado por herramientas/datos-iniciales-sql.mjs). Idempotente.");
L.push(`insert into campeonato (id, nombre, sede, desde, hasta, geo, actual, oficina) values
  (${q(d.campeonato.id)}, ${q(d.campeonato.nombre)}, ${q(d.campeonato.sede)}, ${q(d.campeonato.desde)}, ${q(d.campeonato.hasta)}, ${j(d.geo)}, true, ${j(d.oficina || null)}),
  ('mundial-2027', 'FMBB World Championship Spain 2027', ${q(d.campeonato.sede)}, '2027-04-26', '2027-05-02', ${j(d.geo)}, false, ${j(d.oficina || null)})
on conflict (id) do update set nombre = excluded.nombre, sede = excluded.sede, desde = excluded.desde, hasta = excluded.hasta, geo = excluded.geo, oficina = coalesce(campeonato.oficina, excluded.oficina);`);
for (const c of d.campos) {
  L.push(`insert into campo (campeonato_id, id, nombre, x, y, etiqueta, video_url, lat, lng, fuera, antelacion_min, direccion) values (${q(d.campeonato.id)}, ${q(c.id)}, ${q(c.nombre)}, ${n(c.x)}, ${n(c.y)}, ${q(c.etiqueta || "arriba")}, ${q(c.videoUrl)}, ${n(c.lat)}, ${n(c.lng)}, ${c.fuera ? "true" : "false"}, ${Number(c.antelacionMin) || 0}, ${c.direccion ? j(c.direccion) : "null"})
on conflict (campeonato_id, id) do update set nombre = excluded.nombre, x = excluded.x, y = excluded.y, etiqueta = excluded.etiqueta, lat = excluded.lat, lng = excluded.lng, fuera = excluded.fuera, antelacion_min = excluded.antelacion_min, direccion = excluded.direccion;`);
}
d.disciplinas.forEach((x, i) => {
  L.push(`insert into disciplina (campeonato_id, id, nombre, tipo, campo_id, categorias, orden, equipo_cuentan) values (${q(d.campeonato.id)}, ${q(x.id)}, ${q(x.nombre)}, ${q(x.tipo)}, ${x.campoId ? q(x.campoId) : "null"}, ${j(x.categorias)}, ${i}, ${Number(x.equipoCuentan) || 3})
on conflict (campeonato_id, id) do update set nombre = excluded.nombre, tipo = excluded.tipo, campo_id = excluded.campo_id, categorias = excluded.categorias, orden = excluded.orden, equipo_cuentan = excluded.equipo_cuentan;`);
});
L.push(`delete from punto_plano where campeonato_id = ${q(d.campeonato.id)};`);
for (const p of d.puntos) L.push(`insert into punto_plano (campeonato_id, tipo, nombre, x, y, lat, lng) values (${q(d.campeonato.id)}, ${q(p.tipo)}, ${q(p.nombre)}, ${n(p.x)}, ${n(p.y)}, ${n(p.lat)}, ${n(p.lng)});`);
L.push(`delete from enlace where campeonato_id = ${q(d.campeonato.id)};`);
d.enlaces.filter((e) => !e.url.includes("example.org")).forEach((e, i) => L.push(`insert into enlace (campeonato_id, nombre, url, orden) values (${q(d.campeonato.id)}, ${q(e.nombre)}, ${q(e.url)}, ${i});`));
L.push(`delete from actividad where campeonato_id = ${q(d.campeonato.id)};`);
for (const a of d.actividades) L.push(`insert into actividad (campeonato_id, nombre, dia, hora, lugar) values (${q(d.campeonato.id)}, ${q(a.nombre)}, ${q(a.dia)}, ${q(a.hora)}, ${q(a.lugar)});`);
writeFileSync(new URL("../db/04_datos_iniciales.sql", import.meta.url), L.join("\n") + "\n");
console.log("db/04_datos_iniciales.sql:", L.length, "sentencias");
