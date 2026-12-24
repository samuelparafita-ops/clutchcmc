-- Importes en céntimos. Fechas sin hora, en día natural de España.

create table usuarios (
  id text primary key check (id in ('samu', 'fabian')),
  nombre text not null,
  -- Vacía hasta que la persona elige su contraseña con el código de activación.
  clave text
);
insert into usuarios (id, nombre) values ('samu', 'Samu'), ('fabian', 'Fabián');

create table sesiones (
  -- Huella del testigo: con una copia de la tabla no se puede entrar.
  huella text primary key,
  usuario_id text not null references usuarios on delete cascade,
  caduca timestamptz not null
);

create table intentos (
  id bigint generated always as identity primary key,
  usuario_id text not null,
  ip text not null,
  momento timestamptz not null default now()
);
create index on intentos (momento);

create table clientes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  perfil text not null check (perfil in ('fisio', 'readaptador', 'preparador', 'clinica')),
  contacto text not null default '',
  correo text not null default '',
  telefono text not null default '',
  ciudad text not null default '',
  origen text not null check (origen in ('anuncio_instagram', 'anuncio_linkedin', 'organico', 'recomendacion', 'otro')),
  profesionales integer check (profesionales >= 0),
  atletas integer check (atletas >= 0),
  notas text not null default '',
  cobro_fallido boolean not null default false,
  creado timestamptz not null default now()
);

create table suscripciones (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes on delete cascade,
  plan text not null check (plan in ('basico', 'pro')),
  periodicidad text not null check (periodicidad in ('mensual', 'semestral', 'anual')),
  importe integer not null check (importe >= 0),
  inicio date not null,
  -- Primer día sin servicio.
  fin date check (fin > inicio)
);
create index on suscripciones (cliente_id);

create table ingresos (
  id uuid primary key default gen_random_uuid(),
  fecha date not null,
  concepto text not null,
  importe integer not null check (importe > 0)
);

create table gastos (
  id uuid primary key default gen_random_uuid(),
  fecha date not null,
  concepto text not null,
  proveedor text not null default '',
  categoria text not null check (categoria in ('mantenimiento', 'proveedores', 'subcontratas', 'publicidad', 'otros')),
  -- Lo pagado, con IVA incluido.
  total integer not null check (total > 0),
  iva integer not null check (iva in (0, 4, 10, 21)),
  pagado_por text not null check (pagado_por in ('empresa', 'samu', 'fabian')),
  -- Porcentaje que asume Samu; el resto es de Fabián. Solo cuenta si no lo paga la empresa.
  parte_samu integer not null default 50 check (parte_samu between 0 and 100),
  repite text not null default 'no' check (repite in ('no', 'mensual', 'anual')),
  -- Último día en que puede repetirse.
  repite_hasta date check (repite_hasta >= fecha)
);

create table liquidaciones (
  id uuid primary key default gen_random_uuid(),
  fecha date not null,
  de text not null references usuarios,
  importe integer not null check (importe > 0),
  nota text not null default ''
);

create table publicaciones (
  id uuid primary key default gen_random_uuid(),
  red text not null check (red in ('instagram', 'linkedin')),
  tipo text not null check (tipo in ('organica', 'anuncio')),
  formato text not null check (formato in ('reel', 'carrusel', 'imagen', 'historia', 'texto', 'video', 'documento')),
  titulo text not null,
  texto text not null default '',
  enlace text not null default '',
  fecha date not null,
  hora text not null default '',
  estado text not null check (estado in ('idea', 'preparacion', 'programada', 'publicada')),
  responsable text not null check (responsable in ('samu', 'fabian', 'ambos')),
  -- Resultados: vacíos mientras no se apunten.
  inversion integer check (inversion >= 0),
  impresiones integer check (impresiones >= 0),
  alcance integer check (alcance >= 0),
  interacciones integer check (interacciones >= 0),
  clics integer check (clics >= 0),
  contactos integer check (contactos >= 0)
);
create index on publicaciones (red, fecha);

create table tareas (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  notas text not null default '',
  tipo text not null check (tipo in ('tarea', 'plazo', 'reunion')),
  fecha date not null,
  hora text not null default '',
  asignada text not null check (asignada in ('samu', 'fabian', 'ambos')),
  hecha boolean not null default false
);
create index on tareas (fecha);
