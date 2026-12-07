#!/bin/bash
# Prueba de scripts/backup-innovapp.sh sin tocar nada real: BD innovapp_test (créala con scripts/test-db.sh), claves age
# desechables, un «destino externo» en una carpeta y un curl falso (no se envía ningún email).   Necesita root.
set -uo pipefail
RAIZ=$(cd "$(dirname "$0")/.." && pwd)
S=$(mktemp -d); trap 'rm -rf "$S"' EXIT
mkdir -p "$S/app/storage/facturacion" "$S/bin"; echo pdf > "$S/app/storage/facturacion/f.pdf"
age-keygen -o "$S/centro.key" 2>/dev/null; age-keygen -o "$S/servidor.key" 2>/dev/null
URL=$(grep -E '^DATABASE_URL=' "$RAIZ/.env" | cut -d= -f2- | tr -d '"'); URL=${URL%%\?*}
(umask 077; printf 'DATABASE_URL=%s/innovapp_test\nRESEND_API_KEY=re_falsa\nRESEND_FROM=pruebas@example.test\nBACKUP_AGE_RECIPIENT=%s\n' "${URL%/*}" "$(age-keygen -y "$S/centro.key")" > "$S/app/.env")
cat > "$S/bin/curl" <<F
#!/bin/bash
cat > /dev/null
while [ \$# -gt 0 ]; do [ "\$1" = --data-binary ] && echo "\$2" >> "$S/emails"; shift; done
printf '{"id":"falso"}\n200'
F
chmod +x "$S/bin/curl"
export INNOVAPP_APP="$S/app" INNOVAPP_DEST="$S/copias" INNOVAPP_LOG="$S/log" INNOVAPP_CLAVE="$S/servidor.key" INNOVAPP_LOCK="$S/lock" INNOVAPP_PATH="$S/bin:"
FALLOS=0
comprueba() { if eval "$2"; then echo "  OK    $1"; else echo "  FALLA $1"; FALLOS=$((FALLOS + 1)); fi; }
emails() { [ -f "$S/emails" ] && wc -l < "$S/emails" || echo 0; }
correr() { "$RAIZ/scripts/backup-innovapp.sh" > "$S/salida" 2>&1; }

correr; rc=$?
comprueba "copia cifrada sin destino externo" '[ $rc = 0 ] && grep -q ^BACKUP_TS= "$S/salida" && [ "$(find "$S/copias" -name "*.age" | wc -l)" = 4 ] && [ -z "$(find "$S/copias" -name "*.dump" -o -name "*.tar.gz")" ]'
comprueba "dos destinatarios y la abren las dos claves" 'f=$(ls "$S"/copias/db/*.age); [ "$(sed -n "/^---/q;p" "$f" | grep -ac "^-> X25519 ")" = 2 ] && age -d -i "$S/centro.key" -o "$S/claro" "$f" && head -c5 "$S/claro" | grep -q PGDMP && age -d -i "$S/servidor.key" "$f" >/dev/null'
comprueba "las sumas coinciden y no quedan temporales" '(cd "$S/copias" && sha256sum -c --quiet SHA256SUMS) && [ -z "$(ls -A "$S/copias" | grep "^.tmp")" ] && [ "$(emails)" = 0 ]'

echo 'BACKUP_EXTERNO=si' >> "$S/app/.env"; sleep 1
correr; rc=$?
comprueba "externo sin claves de B2: la copia local vale y llega un email" '[ $rc = 0 ] && [ "$(emails)" = 1 ] && grep -q "faltan B2_KEY_ID" "$S/emails"'

: > "$S/emails"; sleep 1
INNOVAPP_REMOTO="$S/externo" INNOVAPP_PRUEBA_EXTERNA=si correr; rc=$?
comprueba "externo: suben solo .age (diarias, semanales y mensuales)" '[ $rc = 0 ] && [ -z "$(find "$S/externo" -type f ! -name "*.age")" ] && [ "$(find "$S/externo/semanales" -type f | wc -l)" = 4 ] && [ "$(find "$S/externo/mensuales" -type f | wc -l)" = 4 ] && [ "$(find "$S/externo/diarias" -type f | wc -l)" = 12 ]'
comprueba "bajada, descifrada y restaurada en una BD temporal que luego se borra" 'grep -q "Comprobación externa OK" "$S/log" && [ "$(emails)" = 0 ] && [ -z "$(su postgres -c "psql -Atc \"select datname from pg_database where datname like '\''innovapp\\_rest%'\''\"")" ]'

: > "$S/emails"; sleep 1; INNOVAPP_REMOTO="$S/externo" INNOVAPP_CLAVE="$S/no-hay.key" INNOVAPP_PRUEBA_EXTERNA=si correr
comprueba "si lo externo no se puede abrir, llega un email" '[ "$(emails)" = 1 ] && grep -q "NO se puede recuperar" "$S/emails"'

: > "$S/emails"; sed -i 's#/innovapp_test$#/no_existe#' "$S/app/.env"; sleep 1
correr; rc=$?
comprueba "base de datos caída: falla y avisa" '[ $rc != 0 ] && [ "$(emails)" = 1 ] && grep -q "ha FALLADO" "$S/emails"'

[ "$FALLOS" = 0 ] && echo "TODO OK" || { echo "$FALLOS fallo(s)"; grep -vE "Archivos|Rotación|Facturación:|BD:" "$S/log" | head -40; exit 1; }
