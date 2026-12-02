-- App FMBB 2027 · 04 Datos iniciales (generado por herramientas/datos-iniciales-sql.mjs). Idempotente.
insert into campeonato (id, nombre, sede, desde, hasta, geo, actual, oficina) values
  ('nacionales-2027', 'Campeonatos Nacionales CEPPB 2027', 'Complejo Deportivo Bahía Sur, San Fernando (Cádiz)', '2027-02-19', '2027-02-21', '{"calibracion":[{"nombre":"Estadio Iberoamericano (centro)","lat":36.47012,"lng":-6.20745,"x":24,"y":84},{"nombre":"Campo de fútbol (césped artificial)","lat":36.46988,"lng":-6.2093,"x":34.5,"y":66},{"nombre":"Centro comercial Bahía Sur","lat":36.47063,"lng":-6.21047,"x":45.5,"y":68}],"centro":{"lat":36.47012,"lng":-6.20745},"radioMetros":1500,"comprobadaSobreElTerreno":false}'::jsonb, true, '{"visitante":{"whatsapp":null},"participante":{"whatsapp":null}}'::jsonb),
  ('mundial-2027', 'FMBB World Championship Spain 2027', 'Complejo Deportivo Bahía Sur, San Fernando (Cádiz)', '2027-04-26', '2027-05-02', '{"calibracion":[{"nombre":"Estadio Iberoamericano (centro)","lat":36.47012,"lng":-6.20745,"x":24,"y":84},{"nombre":"Campo de fútbol (césped artificial)","lat":36.46988,"lng":-6.2093,"x":34.5,"y":66},{"nombre":"Centro comercial Bahía Sur","lat":36.47063,"lng":-6.21047,"x":45.5,"y":68}],"centro":{"lat":36.47012,"lng":-6.20745},"radioMetros":1500,"comprobadaSobreElTerreno":false}'::jsonb, false, '{"visitante":{"whatsapp":null},"participante":{"whatsapp":null}}'::jsonb)
on conflict (id) do update set nombre = excluded.nombre, sede = excluded.sede, desde = excluded.desde, hasta = excluded.hasta, geo = excluded.geo, oficina = coalesce(campeonato.oficina, excluded.oficina);
insert into campo (campeonato_id, id, nombre, x, y, etiqueta, video_url, lat, lng) values ('nacionales-2027', 'estadio', 'Estadio', 40, 84, 'arriba', 'https://example.org/directo/estadio', 36.47012, -6.20745)
on conflict (campeonato_id, id) do update set nombre = excluded.nombre, x = excluded.x, y = excluded.y, etiqueta = excluded.etiqueta, lat = excluded.lat, lng = excluded.lng;
insert into campo (campeonato_id, id, nombre, x, y, etiqueta, video_url, lat, lng) values ('nacionales-2027', 'futbol', 'Campo de fútbol', 57.5, 66, 'derecha', 'https://example.org/directo/futbol', 36.46988, -6.2093)
on conflict (campeonato_id, id) do update set nombre = excluded.nombre, x = excluded.x, y = excluded.y, etiqueta = excluded.etiqueta, lat = excluded.lat, lng = excluded.lng;
insert into campo (campeonato_id, id, nombre, x, y, etiqueta, video_url, lat, lng) values ('nacionales-2027', 'obediencia', 'Campo de obediencia', 62.5, 55, 'derecha', null, 36.46953, -6.210044)
on conflict (campeonato_id, id) do update set nombre = excluded.nombre, x = excluded.x, y = excluded.y, etiqueta = excluded.etiqueta, lat = excluded.lat, lng = excluded.lng;
insert into campo (campeonato_id, id, nombre, x, y, etiqueta, video_url, lat, lng) values ('nacionales-2027', 'pista-agility', 'Pista de Agility', 55.5, 55, 'izquierda', null, 36.469281, -6.209569)
on conflict (campeonato_id, id) do update set nombre = excluded.nombre, x = excluded.x, y = excluded.y, etiqueta = excluded.etiqueta, lat = excluded.lat, lng = excluded.lng;
insert into campo (campeonato_id, id, nombre, x, y, etiqueta, video_url, lat, lng) values ('nacionales-2027', 'estructura', 'Sala de exposición', 60, 87, 'derecha', null, 36.470977, -6.208696)
on conflict (campeonato_id, id) do update set nombre = excluded.nombre, x = excluded.x, y = excluded.y, etiqueta = excluded.etiqueta, lat = excluded.lat, lng = excluded.lng;
insert into disciplina (campeonato_id, id, nombre, tipo, campo_id, categorias, orden) values ('nacionales-2027', 'igp', 'IGP', 'IGP', 'estadio', '["IGP 3"]'::jsonb, 0)
on conflict (campeonato_id, id) do update set nombre = excluded.nombre, tipo = excluded.tipo, campo_id = excluded.campo_id, categorias = excluded.categorias, orden = excluded.orden;
insert into disciplina (campeonato_id, id, nombre, tipo, campo_id, categorias, orden) values ('nacionales-2027', 'mondioring', 'Mondioring', 'Mondioring', 'futbol', '["Grado 1","Grado 2","Grado 3"]'::jsonb, 1)
on conflict (campeonato_id, id) do update set nombre = excluded.nombre, tipo = excluded.tipo, campo_id = excluded.campo_id, categorias = excluded.categorias, orden = excluded.orden;
insert into disciplina (campeonato_id, id, nombre, tipo, campo_id, categorias, orden) values ('nacionales-2027', 'agility', 'Agility', 'Agility', 'pista-agility', '["Small","Medium","Intermediate","Large"]'::jsonb, 2)
on conflict (campeonato_id, id) do update set nombre = excluded.nombre, tipo = excluded.tipo, campo_id = excluded.campo_id, categorias = excluded.categorias, orden = excluded.orden;
insert into disciplina (campeonato_id, id, nombre, tipo, campo_id, categorias, orden) values ('nacionales-2027', 'belleza', 'Belleza', 'Belleza', 'estructura', '["Clase abierta","Clase trabajo","Clase campeones"]'::jsonb, 3)
on conflict (campeonato_id, id) do update set nombre = excluded.nombre, tipo = excluded.tipo, campo_id = excluded.campo_id, categorias = excluded.categorias, orden = excluded.orden;
insert into disciplina (campeonato_id, id, nombre, tipo, campo_id, categorias, orden) values ('nacionales-2027', 'obediencia', 'Obediencia', 'Obediencia', 'obediencia', '["Clase 3"]'::jsonb, 4)
on conflict (campeonato_id, id) do update set nombre = excluded.nombre, tipo = excluded.tipo, campo_id = excluded.campo_id, categorias = excluded.categorias, orden = excluded.orden;
insert into disciplina (campeonato_id, id, nombre, tipo, campo_id, categorias, orden) values ('nacionales-2027', 'canicross', 'Canicross', 'Canicross', null, '[]'::jsonb, 5)
on conflict (campeonato_id, id) do update set nombre = excluded.nombre, tipo = excluded.tipo, campo_id = excluded.campo_id, categorias = excluded.categorias, orden = excluded.orden;
delete from punto_plano where campeonato_id = 'nacionales-2027';
insert into punto_plano (campeonato_id, tipo, nombre, x, y, lat, lng) values ('nacionales-2027', 'village', 'Village y atención al visitante y al competidor', 35.5, 74, 36.470324, -6.209118);
insert into punto_plano (campeonato_id, tipo, nombre, x, y, lat, lng) values ('nacionales-2027', 'premiaciones', 'Concentración y premiaciones', 36, 87, 36.470977, -6.208696);
insert into punto_plano (campeonato_id, tipo, nombre, x, y, lat, lng) values ('nacionales-2027', 'feria', 'Feria del Perro (stands)', 45.5, 68, 36.47063, -6.21047);
insert into punto_plano (campeonato_id, tipo, nombre, x, y, lat, lng) values ('nacionales-2027', 'hotel', 'Hotel', 34, 38, 36.468506, -6.210275);
insert into punto_plano (campeonato_id, tipo, nombre, x, y, lat, lng) values ('nacionales-2027', 'aparcamiento', 'Aparcamiento controlado', 13.6, 19, 36.466381, -6.208668);
insert into punto_plano (campeonato_id, tipo, nombre, x, y, lat, lng) values ('nacionales-2027', 'caravanas', 'Aparcamiento de caravanas', 70, 82, 36.472759, -6.212724);
insert into punto_plano (campeonato_id, tipo, nombre, x, y, lat, lng) values ('nacionales-2027', 'canicross', 'Zona de Canicross', 83, 48, 36.471899, -6.215446);
insert into punto_plano (campeonato_id, tipo, nombre, x, y, lat, lng) values ('nacionales-2027', 'arco', 'Arco de salida del Canicross', 68.4, 63, 36.471751, -6.213243);
delete from enlace where campeonato_id = 'nacionales-2027';
insert into enlace (campeonato_id, nombre, url, orden) values ('nacionales-2027', 'Web del CEPPB', 'https://www.ceppb.info', 0);
insert into enlace (campeonato_id, nombre, url, orden) values ('nacionales-2027', 'FMBB 2027', 'https://fmbb.be/2027/', 1);
delete from actividad where campeonato_id = 'nacionales-2027';
insert into actividad (campeonato_id, nombre, dia, hora, lugar) values ('nacionales-2027', 'Punto de encuentro para la ceremonia de apertura', '2027-02-19', '18:30', 'Parque Almirante Laulhé');
insert into actividad (campeonato_id, nombre, dia, hora, lugar) values ('nacionales-2027', 'Ceremonia de apertura', '2027-02-19', '19:00', 'Plaza del Rey (Ayuntamiento)');
insert into actividad (campeonato_id, nombre, dia, hora, lugar) values ('nacionales-2027', 'Punto de encuentro de guías', '2027-02-20', '14:00', 'Centro comercial');
insert into actividad (campeonato_id, nombre, dia, hora, lugar) values ('nacionales-2027', 'Entrega de trofeos y clausura', '2027-02-21', '18:00', 'Estadio');
