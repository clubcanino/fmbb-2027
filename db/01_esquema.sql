-- App FMBB 2027 · 01 Esquema. Idempotente: se puede volver a pegar entero.
-- Los nombres de estado y de tipo son los mismos que usa la app (camelCase donde ella lo hace).

create extension if not exists pgcrypto;

create table if not exists campeonato (
  id text primary key,
  nombre text not null,
  sede text not null default '',
  desde date not null,
  hasta date not null,
  geo jsonb,
  actual boolean not null default false,
  oficina jsonb
);
alter table campeonato add column if not exists oficina jsonb;

create table if not exists campo (
  campeonato_id text not null references campeonato(id),
  id text not null,
  nombre text not null,
  x numeric not null default 50,
  y numeric not null default 50,
  etiqueta text not null default 'arriba',
  video_url text,
  lat double precision,
  lng double precision,
  primary key (campeonato_id, id)
);
-- Campos fuera del recinto (p. ej. los campos de rastro de la fase A de IGP): sin burbuja en el plano; el participante
-- recibe ubicación y hora, y debe presentarse con antelación (minutos).
alter table campo add column if not exists fuera boolean not null default false;
alter table campo add column if not exists antelacion_min int not null default 0 check (antelacion_min between 0 and 240);
alter table campo add column if not exists direccion jsonb;

create table if not exists disciplina (
  campeonato_id text not null references campeonato(id),
  id text not null,
  nombre text not null,
  tipo text not null check (tipo in ('IGP','Mondioring','Agility','Obediencia','Canicross','Belleza')),
  campo_id text,
  categorias jsonb not null default '[]'::jsonb,
  orden int not null default 0,
  primary key (campeonato_id, id),
  foreign key (campeonato_id, campo_id) references campo(campeonato_id, id)
);
-- Clasificación por equipos: cuántos resultados individuales (los mejores) suman por país
alter table disciplina add column if not exists equipo_cuentan int not null default 3 check (equipo_cuentan between 1 and 10);

create table if not exists binomio (
  id uuid primary key default gen_random_uuid(),
  campeonato_id text not null references campeonato(id),
  disciplina_id text not null,
  dorsal int not null check (dorsal > 0),
  pais text not null check (pais ~ '^[A-Z]{2}$'),
  guia text not null,
  perro text not null,
  variedad text,
  categoria text,
  foto_url text,
  estado text not null default 'activo' check (estado in ('activo','retirado')),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  unique (campeonato_id, disciplina_id, dorsal),
  foreign key (campeonato_id, disciplina_id) references disciplina(campeonato_id, id)
);
-- Correo del guía (viene del Excel, opcional): con él, el participante entra en la app con su correo y gestiona su perfil.
-- Nunca sale en los datos públicos (datos_campeonato solo dice si tiene cuenta).
alter table binomio add column if not exists correo text check (correo is null or correo ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$');
create index if not exists binomio_correo on binomio (lower(correo));

create table if not exists salida (
  id uuid primary key default gen_random_uuid(),
  campeonato_id text not null references campeonato(id),
  disciplina_id text not null,
  binomio_id uuid not null references binomio(id),
  fase text not null default 'Único',
  dia date not null,
  campo_id text not null,
  orden int not null check (orden > 0),
  hora_prevista time not null,
  estado text not null default 'pendiente' check (estado in ('pendiente','enPista','terminado','saltado','noPresentado','retirado','descalificado','anulada')),
  hora_entrada timestamptz,
  hora_salida timestamptz,
  actualizado_en timestamptz not null default now(),
  unique (binomio_id, fase),
  foreign key (campeonato_id, campo_id) references campo(campeonato_id, id),
  foreign key (campeonato_id, disciplina_id) references disciplina(campeonato_id, id)
);
create index if not exists salida_campeonato_dia on salida (campeonato_id, dia, campo_id, orden);
-- Si una versión anterior creó la restricción sin 'anulada', se amplía
alter table salida drop constraint if exists salida_estado_check;
alter table salida add constraint salida_estado_check check (estado in ('pendiente','enPista','terminado','saltado','noPresentado','retirado','descalificado','anulada'));

-- Retraso declarado por el operador y pausa, por campo y día (lo que no se deduce de las salidas)
create table if not exists estado_campo (
  campeonato_id text not null references campeonato(id),
  campo_id text not null,
  dia date not null,
  retraso_min int not null default 0,
  pausa_hasta timestamptz,
  actualizado_en timestamptz not null default now(),
  primary key (campeonato_id, campo_id, dia),
  foreign key (campeonato_id, campo_id) references campo(campeonato_id, id)
);

create table if not exists calificacion (
  salida_id uuid primary key references salida(id),
  total numeric not null,
  detalle jsonb not null default '{}'::jsonb,
  actualizado_en timestamptz not null default now()
);

create table if not exists actividad (
  id uuid primary key default gen_random_uuid(),
  campeonato_id text not null references campeonato(id),
  nombre text not null,
  dia date not null,
  hora time not null,
  lugar text not null default ''
);

create table if not exists punto_plano (
  id uuid primary key default gen_random_uuid(),
  campeonato_id text not null references campeonato(id),
  tipo text not null,
  nombre text not null,
  x numeric not null,
  y numeric not null,
  lat double precision,
  lng double precision
);

create table if not exists enlace (
  id uuid primary key default gen_random_uuid(),
  campeonato_id text not null references campeonato(id),
  nombre text not null,
  url text not null check (url like 'https://%'),
  orden int not null default 0
);

create table if not exists aviso (
  id uuid primary key default gen_random_uuid(),
  campeonato_id text not null references campeonato(id),
  fecha timestamptz not null default now(),
  texto text not null,
  disciplina_id text,
  publicado boolean not null default true
);

create table if not exists incidencia (
  id uuid primary key default gen_random_uuid(),
  campeonato_id text not null references campeonato(id),
  disciplina_id text,
  fecha timestamptz not null default now(),
  texto text not null,
  autor uuid
);

-- Cuentas de la organización. Santi (admin) las crea por correo; el usuario se ata al entrar por enlace mágico.
create table if not exists perfil (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  correo text not null unique,
  nombre text not null default '',
  rol text not null check (rol in ('admin','operador','comunicacion','jefe_equipo')),
  pais text check (pais is null or pais ~ '^[A-Z]{2}$'),
  disciplinas text[] not null default '{}',
  campeonato_id text references campeonato(id),
  aceptado boolean not null default false,
  creado_en timestamptz not null default now(),
  constraint jefe_con_pais check (rol <> 'jefe_equipo' or pais is not null)
);
alter table perfil add column if not exists campeonato_id text references campeonato(id);
-- Un jefe de equipo por país y campeonato
create unique index if not exists perfil_un_jefe_por_pais on perfil (campeonato_id, pais) where rol = 'jefe_equipo' and aceptado;

-- Registro de acciones de pista (deshacer, auditoría, dos operadores). El id lo genera el móvil: reenviar no duplica.
create table if not exists accion (
  id uuid primary key,
  campeonato_id text not null references campeonato(id),
  disciplina_id text,
  salida_id uuid,
  tipo text not null,
  datos jsonb not null default '{}'::jsonb,
  antes jsonb,
  autor uuid not null,
  hora_movil timestamptz,
  creada_en timestamptz not null default clock_timestamp(),
  deshecha boolean not null default false
);
-- clock_timestamp(): dentro de una misma transacción (pruebas, lotes) cada acción lleva su instante real y el orden de «deshacer» es el correcto
alter table accion alter column creada_en set default clock_timestamp();
create index if not exists accion_autor_disciplina on accion (autor, campeonato_id, disciplina_id, creada_en desc);

-- Correcciones propuestas por los jefes de equipo (fotos, nombres); las aprueba el administrador.
create table if not exists binomio_correccion (
  id uuid primary key default gen_random_uuid(),
  binomio_id uuid not null references binomio(id),
  cambios jsonb not null,
  autor uuid not null,
  estado text not null default 'pendiente' check (estado in ('pendiente','aprobada','rechazada')),
  creada_en timestamptz not null default now(),
  resuelta_en timestamptz
);
