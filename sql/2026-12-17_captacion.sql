-- =============================================================================
-- Captación: registros de todas las campañas (formularios de libros, promos, anuncios…)
-- Base de datos: innovapp_db (como innovapp_user). Después: npx prisma generate (los modelos ya
-- están en prisma/schema.prisma).
--
--   * Una fila por persona y campaña. Las campañas se definen en lib/captacion/config.ts.
--   * Los campos propios de cada formulario van en «datos» (jsonb): una campaña nueva no toca el esquema.
--   * Las inscripciones de /webgratis siguen en "PromoEntry"; el panel las muestra junto a estas.
-- =============================================================================
BEGIN;

CREATE TABLE captacion_registros (
  id                   text        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  campana              text        NOT NULL,                    -- slug de lib/captacion/config.ts
  medio                text        NOT NULL DEFAULT 'directo',  -- utm_source de la visita, o «directo»
  nombre               text        NOT NULL,
  email                text        NOT NULL CHECK (email = lower(btrim(email)) AND email LIKE '%_@_%._%'),
  datos                jsonb       NOT NULL DEFAULT '{}',       -- respuestas propias de la campaña
  novedades            boolean     NOT NULL DEFAULT false,      -- marcó la casilla (la suscripción real está en la newsletter)
  consentimiento_texto text        NOT NULL CHECK (length(btrim(consentimiento_texto)) > 0),
  ip                   text,
  user_agent           text,
  token                text        NOT NULL UNIQUE,             -- enlace personal de descarga
  enviado_at           timestamptz,                             -- último email con el enlace
  descargas            integer     NOT NULL DEFAULT 0,
  descargado_at        timestamptz,                             -- última descarga
  notas                text,
  created_at           timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campana, email)
);
CREATE INDEX captacion_registros_created_idx ON captacion_registros (created_at DESC);

-- PDF que entrega una campaña (el archivo está en storage/captacion, fuera del repo)
CREATE TABLE captacion_archivos (
  campana     text        PRIMARY KEY,
  nombre      text        NOT NULL,
  ruta        text        NOT NULL,
  bytes       integer     NOT NULL CHECK (bytes > 0),
  subido_por  text,
  subido_at   timestamptz NOT NULL DEFAULT now()
);

-- Newsletter: sector propio para los lectores de los libros, para no mezclarlos con los negocios
ALTER TABLE newsletter_suscriptores DROP CONSTRAINT newsletter_suscriptores_sector_check;
ALTER TABLE newsletter_suscriptores ADD CONSTRAINT newsletter_suscriptores_sector_check
  CHECK (sector IN ('inmobiliaria', 'restaurante', 'ecommerce', 'lectores', 'otro'));
ALTER TABLE newsletter_campanas DROP CONSTRAINT newsletter_campanas_sectores_check;
ALTER TABLE newsletter_campanas ADD CONSTRAINT newsletter_campanas_sectores_check
  CHECK (sectores <@ ARRAY['inmobiliaria', 'restaurante', 'ecommerce', 'lectores', 'otro']::text[]);

COMMIT;
