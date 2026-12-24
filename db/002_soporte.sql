create table incidencias (
  id uuid primary key default gen_random_uuid(),
  -- Identificador que pone el bot. Repetirlo actualiza la misma incidencia.
  referencia text not null unique,
  -- Momento del último aviso del bot: uno repetido o más antiguo no pisa nada.
  momento timestamptz not null,
  abierta timestamptz not null,
  resuelta timestamptz,
  estado text not null check (estado in ('abierta', 'escalada', 'resuelta')),
  -- Quién la cerró. Vacío mientras no esté resuelta.
  resuelta_por text check (resuelta_por in ('bot', 'samu', 'fabian')),
  gravedad text not null check (gravedad in ('baja', 'media', 'alta')),
  categoria text not null check (categoria in ('acceso', 'pagos', 'datos', 'error', 'duda', 'sugerencia', 'otra')),
  apartado text not null default '',
  titulo text not null,
  resumen text not null default '',
  solucion text not null default '',
  correo text not null default '',
  dispositivo text not null default '',
  version text not null default '',
  -- Lo que se decide en el panel; el bot no lo toca.
  asignada text check (asignada in ('samu', 'fabian', 'ambos')),
  notas text not null default '',
  check ((estado = 'resuelta') = (resuelta is not null)),
  check ((estado = 'resuelta') = (resuelta_por is not null))
);
create index on incidencias (abierta);
