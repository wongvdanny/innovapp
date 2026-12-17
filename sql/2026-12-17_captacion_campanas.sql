-- =============================================================================
-- Captación: las campañas se crean desde /admin/captacion (antes, en código) y los registros
-- admiten cualquier formulario. Va DESPUÉS de sql/2026-12-17_captacion.sql (innovapp_db, como
-- innovapp_user). Después: npx prisma generate.
-- =============================================================================
BEGIN;

CREATE TABLE captacion_campanas (
  slug        text        PRIMARY KEY CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 60),
  nombre      text        NOT NULL CHECK (length(btrim(nombre)) > 0),
  tipo        text        NOT NULL DEFAULT '',        -- libre: Libro, Promoción, Sorteo, Feria…
  activa      boolean     NOT NULL DEFAULT true,      -- inactiva = no admite registros nuevos
  entrega_pdf boolean     NOT NULL DEFAULT false,     -- envía por email el PDF subido en el panel
  clave       text        NOT NULL UNIQUE,            -- para enviar registros desde otro servidor
  created_at  timestamptz NOT NULL DEFAULT now()
);

INSERT INTO captacion_campanas (slug, nombre, tipo, activa, entrega_pdf, clave) VALUES
  ('acertijos-s1', 'Libro «101 acertijos»', 'Libro', true, true, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')),
  ('webgratis-2026', '4 webs gratis + IA', 'Promoción', false, false, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''));

ALTER TABLE captacion_registros ADD COLUMN telefono text;
ALTER TABLE captacion_registros ALTER COLUMN nombre DROP NOT NULL;
ALTER TABLE captacion_registros ALTER COLUMN email DROP NOT NULL;
ALTER TABLE captacion_registros ADD CONSTRAINT captacion_registros_contacto_ck CHECK (email IS NOT NULL OR telefono IS NOT NULL);
ALTER TABLE captacion_registros ADD CONSTRAINT captacion_registros_campana_fkey
  FOREIGN KEY (campana) REFERENCES captacion_campanas(slug) ON DELETE RESTRICT;
ALTER TABLE captacion_archivos ADD CONSTRAINT captacion_archivos_campana_fkey
  FOREIGN KEY (campana) REFERENCES captacion_campanas(slug) ON DELETE RESTRICT;

COMMIT;
