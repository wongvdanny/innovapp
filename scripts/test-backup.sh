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
# rclone real, apuntando cada llamada, para comprobar la retención que pide cada subida
printf '#!/bin/bash\necho "$@" >> "%s/rclone-args"\nexec /usr/bin/rclone "$@"\n' "$S" > "$S/bin/rclone"; chmod +x "$S/bin/rclone"
# Datos ficticios en innovapp_test (sin disparadores): 1 factura emitida con PDF, 1 borrador, 1 gasto registrado sin adjunto, 1 previsto
mkdir -p "$S/app/storage/facturacion/facturas/2026"; echo '%PDF-factura' > "$S/app/storage/facturacion/facturas/2026/f1.pdf"
sembrar() { su postgres -c "psql -q -v ON_ERROR_STOP=1 -d innovapp_test" <<SQL
set session_replication_role = replica;
delete from fac_registros_verifactu where factura_id = 'prueba-copias';
delete from fac_facturas where id in ('prueba-copias','prueba-copias-borrador');
delete from fac_gastos where proveedor like 'Prueba copias%';
insert into fac_clientes (id, tipo, razon_social) select 'c', (select unnest from unnest(array['empresa','particular','autonomo']) limit 1), 'Cliente Ficticio' where not exists (select 1 from fac_clientes where id='c');
insert into fac_series (id, codigo, anio, prefijo, ultimo_numero) select 's','F',2099,'PRUEBA',9001 where not exists (select 1 from fac_series where id='s');
insert into fac_facturas (id, serie_codigo, serie_id, numero, num_serie_factura, tipo_factura, estado, fecha_expedicion, fecha_pago, emitida_at, emisor_snapshot, cliente_snapshot, cliente_id, pdf_path, notas, base_imponible, cuota_iva, importe_total, cuota_retencion, liquido_a_cobrar)
 values ('prueba-copias','F','s',9001,'F2026-9001','F1','emitida','2026-05-05',null,now(),'{"nif":"X"}','{"razon_social":"Cliente Ficticio","nif":"00000000T","email":"nadie@example.test","telefono":"600000000"}','c','facturas/2026/f1.pdf','NOTA INTERNA',100,21,121,0,121);
insert into fac_facturas (id, serie_codigo, tipo_factura, estado, descripcion_operacion) values ('prueba-copias-borrador','F','F1','borrador','BORRADOR NO ARCHIVAR');
insert into fac_gastos (proveedor, fecha, estado) values ('Prueba copias registrado','2026-03-03','registrado'), ('Prueba copias previsto','2026-03-03','previsto');
insert into fac_registros_verifactu (tipo_registro, factura_id, id_emisor_factura, num_serie_factura, fecha_expedicion_factura, fecha_hora_huso_gen_registro, huella, cadena_huella, tipo_factura, cuota_total, importe_total, primer_registro)
 values ('alta','prueba-copias','X','F2026-9001','05-05-2026','2026-05-05T10:00:00+02:00','HUELLA-PRUEBA','cadena','F1',21,121,true);
SQL
}
sembrar || { echo "No se pudieron sembrar los datos de prueba"; exit 1; }
limpiar_bd() { su postgres -c "psql -q -d innovapp_test -c \"set session_replication_role = replica; delete from fac_registros_verifactu where factura_id='prueba-copias'; delete from fac_facturas where id like 'prueba-copias%'; delete from fac_gastos where proveedor like 'Prueba copias%'; delete from fac_clientes where id='c'; delete from fac_series where id='s'\""; }
trap 'limpiar_bd; rm -rf "$S"' EXIT
FALLOS=0
comprueba() { if eval "$2"; then echo "  OK    $1"; else echo "  FALLA $1"; FALLOS=$((FALLOS + 1)); fi; }
emails() { [ -f "$S/emails" ] && wc -l < "$S/emails" || echo 0; }
correr() { "$RAIZ/scripts/backup-innovapp.sh" > "$S/salida" 2>&1; }

correr; rc=$?
comprueba "copia cifrada sin destino externo" '[ $rc = 0 ] && grep -q ^BACKUP_TS= "$S/salida" && [ "$(find "$S/copias" -name "*.age" ! -path "*/archivo/*" | wc -l)" = 4 ] && [ -z "$(find "$S/copias" -name "*.dump" -o -name "*.tar.gz")" ]'
comprueba "dos destinatarios y la abren las dos claves" 'f=$(ls "$S"/copias/db/*.age); [ "$(sed -n "/^---/q;p" "$f" | grep -ac "^-> X25519 ")" = 2 ] && age -d -i "$S/centro.key" -o "$S/claro" "$f" && head -c5 "$S/claro" | grep -q PGDMP && age -d -i "$S/servidor.key" "$f" >/dev/null'
comprueba "sin errores por pantalla" '[ "$(grep -vc ^BACKUP_TS= "$S/salida")" = 0 ]'
comprueba "las sumas coinciden y no quedan temporales" '(cd "$S/copias" && sha256sum -c --quiet SHA256SUMS) && [ -z "$(ls -A "$S/copias" | grep "^.tmp")" ] && [ "$(emails)" = 0 ]'

mkdir "$S/x"; age -d -i "$S/centro.key" "$S"/copias/archivo/facturas_2026_*.age 2>/dev/null | tar -xz -C "$S/x"
A="$S/x/facturas_2026"
comprueba "archivo fiscal: emitidas, recibidas registradas, Verifactu y PDF" 'grep -q F2026-9001 "$A/emitidas/facturas.csv" && grep -q HUELLA-PRUEBA "$A/verifactu/registros.csv" && grep -q "Prueba copias registrado" "$A/recibidas/gastos.csv" && [ "$(ls "$A/emitidas/pdf" | wc -l)" = 1 ] && grep -q "Emitidas: 1 · Recibidas: 1 · Registros Verifactu: 1" "$A/LEEME.txt" && grep -q "Prueba copias registrado" <(sed -n "/SIN FICHERO/,\$p" "$A/LEEME.txt") && (cd "$A" && sha256sum -c --quiet MANIFIESTO.sha256)'
comprueba "sin borradores, previstos, notas, correos ni teléfonos" '! grep -rqE "BORRADOR NO ARCHIVAR|Prueba copias previsto|NOTA INTERNA|nadie@example.test|600000000" "$A"'
comprueba "no se repite dentro del mismo mes" '[ "$(ls "$S"/copias/archivo | wc -l)" = 1 ]'

echo 'BACKUP_EXTERNO=si' >> "$S/app/.env"; sleep 1
correr; rc=$?
comprueba "externo sin claves de B2: la copia local vale y llega un email" '[ $rc = 0 ] && [ "$(emails)" = 1 ] && grep -q "faltan B2_KEY_ID" "$S/emails"'

: > "$S/emails"; sleep 1
INNOVAPP_REMOTO="$S/externo" INNOVAPP_PRUEBA_EXTERNA=si correr; rc=$?
comprueba "externo: suben solo .age (diarias, semanales y mensuales)" '[ $rc = 0 ] && [ -z "$(find "$S/externo" -type f ! -name "*.age")" ] && [ "$(find "$S/externo/semanales" -type f | wc -l)" = 4 ] && [ "$(find "$S/externo/mensuales" -type f | wc -l)" = 4 ] && [ "$(find "$S/externo/diarias" -type f | wc -l)" = 12 ] && [ "$(ls "$S/externo/archivo" | wc -l)" = 1 ] && [ ! -d "$S/externo/anual" ]'
comprueba "bajada, descifrada y restaurada en una BD temporal que luego se borra" 'grep -q "Comprobación externa OK" "$S/log" && [ "$(emails)" = 0 ] && [ -z "$(su postgres -c "psql -Atc \"select datname from pg_database where datname like '\''innovapp\\_rest%'\''\"")" ]'

: > "$S/emails"; sleep 1; : > "$S/rclone-args"
INNOVAPP_REMOTO="$S/externo" INNOVAPP_HOY=2027-01-01 correr
comprueba "cierre del año en enero: solo facturación y PDFs, nunca el volcado completo" '[ "$(ls "$S/externo/anual/2026" | sed "s/_[0-9].*//" | sort | tr "\n" " ")" = "innovapp_fac storage_facturacion " ] && [ "$(ls "$S"/copias/archivo/facturas_2026_corte-20270101*.age | wc -l)" = 1 ]'
comprueba "retención pedida: 6 años a archivo/ y anual/, 12 meses a mensuales" '! grep -E "/(archivo|anual)[ /]" "$S/rclone-args" | grep -v -- "retain-until-date 2192d" | grep -q . && grep -q "/anual/2026/.*retain-until-date 2192d" "$S/rclone-args" && grep -q "/archivo .*retain-until-date 2192d" "$S/rclone-args" && ! grep "/mensuales/" "$S/rclone-args" | grep -v -- "retain-until-date 366d" | grep -q .'

: > "$S/emails"; sleep 1; INNOVAPP_REMOTO="$S/externo" INNOVAPP_CLAVE="$S/no-hay.key" INNOVAPP_PRUEBA_EXTERNA=si correr
comprueba "si lo externo no se puede abrir, llega un email" '[ "$(emails)" = 1 ] && grep -q "NO se puede recuperar" "$S/emails"'

: > "$S/emails"; sed -i 's#/innovapp_test$#/no_existe#' "$S/app/.env"; sleep 1
correr; rc=$?
comprueba "base de datos caída: falla y avisa" '[ $rc != 0 ] && [ "$(emails)" = 1 ] && grep -q "ha FALLADO" "$S/emails"'

[ "$FALLOS" = 0 ] && echo "TODO OK" || { echo "$FALLOS fallo(s)"; grep -vE "Archivos|Rotación|Facturación:|BD:" "$S/log" | head -40; exit 1; }
