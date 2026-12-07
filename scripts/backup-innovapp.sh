#!/bin/bash
# Backup de innovapp: volcado completo de innovapp_db, volcado solo de las tablas fac_*
# y tar de storage/facturacion (PDFs de facturas y adjuntos de gastos) y de storage/newsletter (PDFs de campañas).
# Destino: /var/backups/innovapp/{db,fac,storage}/ (root:innovapp-bk, 750/640) · rotación 30 días
# CIFRADO con age para dos destinatarios: BACKUP_AGE_RECIPIENT del .env (su clave privada NO está en el servidor) y la clave del
# servidor /etc/innovapp/restore.key (solo para comprobar que lo guardado se puede abrir). Sin destinatario, copia SIN cifrar y avisa en el log.
# CONSERVACIÓN FISCAL (6 años): (a) archivo/ — solo facturas emitidas y recibidas (PDF + datos) y registros Verifactu, uno por
# ejercicio, en la primera copia de cada mes (de enero a abril, también el del año anterior); (b) en B2, anual/<año>/ — volcado de
# facturación y PDFs tal como quedan al cerrar el año (primera copia de enero). El volcado COMPLETO nunca pasa de 12 meses.
# Fuera del servidor (BACKUP_EXTERNO=si): Backblaze B2 con Object Lock governance, SOLO los .age; el servidor no borra nada
# (lo caducado lo borran las reglas del bucket). El primer domingo de mes se baja una copia de B2 y se restaura en una BD temporal.
# Cualquier fallo manda un email (curl a Resend, ALERTA_EMAIL o contacto@innovapp.es). Cómo restaurar: docs/restaurar.md
# Log: /var/log/innovapp-backup.log · última línea en stdout: BACKUP_TS=<marca>
#
# Se ejecuta SIEMPRE la copia instalada (root:root 0755), nunca la del repo:
#   install -o root -g root -m 0755 scripts/backup-innovapp.sh /usr/local/sbin/innovapp-backup
# Cron (root):  30 3 * * * /usr/local/sbin/innovapp-backup
# Panel admin:  sudo -n /usr/local/sbin/innovapp-backup   (regla en /etc/sudoers.d/innovapp-backup)
# Las variables INNOVAPP_* son solo para scripts/test-backup.sh (por sudo no pasan: env_reset).
set -euo pipefail
umask 027
export PATH=${INNOVAPP_PATH:-}/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
export TZ=Europe/Madrid   # marcas de tiempo y log en hora peninsular (el servidor está en Europe/London)

APP_DIR=${INNOVAPP_APP:-/var/www/innovapp}
DEST=${INNOVAPP_DEST:-/var/backups/innovapp}
LOG=${INNOVAPP_LOG:-/var/log/innovapp-backup.log}
CLAVE_PRUEBA=${INNOVAPP_CLAVE:-/etc/innovapp/restore.key}
GRUPO=innovapp-bk
RETENCION_DIAS=30
TS=$(date +%Y%m%d_%H%M%S)
TMP=""; BD_PRUEBA=""
# Sin las variables PG* del usuario de la web, que su heredaría (no puede crear bases de datos)
como_postgres() { env -u PGUSER -u PGPASSWORD -u PGHOST -u PGPORT -u PGDATABASE su postgres -c "$1"; }

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" >> "$LOG"; }
env_valor() { # la variable del .env (sin ejecutar el fichero)
  local v
  v=$(sed -n "s/^[[:space:]]*$1=//p" "$APP_DIR/.env" 2>/dev/null | tail -1) || true
  v=${v%$'\r'}; v=${v#\"}; v=${v%\"}; v=${v#\'}; v=${v%\'}
  printf '%s' "$v"
}
json_texto() {
  local s=$1
  s=${s//\\/\\\\}; s=${s//\"/\\\"}; s=${s//$'\n'/\\n}
  printf '"%s"' "$(printf '%s' "$s" | tr -d '\000-\037')"
}
# Solo bash + curl: el aviso sale aunque la web, Node o la base de datos no respondan
alerta() {
  local asunto="[innovapp] $1" texto="$2
Servidor: $(hostname). Revisa $LOG y docs/restaurar.md." key from to resp
  log "ALERTA: $asunto"
  key=$(env_valor RESEND_API_KEY); from=$(env_valor RESEND_FROM); to=$(env_valor ALERTA_EMAIL); to=${to:-contacto@innovapp.es}
  [ -n "$key" ] && [ -n "$from" ] || { log "ALERTA NO ENVIADA: falta RESEND_API_KEY o RESEND_FROM"; return 0; }
  resp=$(printf 'header = "Authorization: Bearer %s"\n' "$key" | curl --silent --show-error --max-time 30 --retry 3 --config - \
    -H 'Content-Type: application/json' --data-binary "{\"from\":$(json_texto "$from"),\"to\":[$(json_texto "$to")],\"subject\":$(json_texto "$asunto"),\"text\":$(json_texto "$texto")}" \
    -w '\n%{http_code}' https://api.resend.com/emails 2>&1) || true
  if [ "${resp##*$'\n'}" = 200 ]; then log "ALERTA enviada a $to (Resend: ${resp%$'\n'*})"; else log "ALERTA NO ENVIADA (HTTP ${resp##*$'\n'}): ${resp%$'\n'*}"; fi
}

EXITO=0; MOTIVO="el script terminó antes de completar la copia"
al_salir() {
  local rc=$?
  set +e
  [ -n "$BD_PRUEBA" ] && como_postgres "dropdb --if-exists $BD_PRUEBA" >/dev/null 2>&1
  [ -n "$TMP" ] && rm -rf "$TMP"
  [ "$EXITO" = 1 ] || alerta "La copia de seguridad ha FALLADO" "Motivo: $MOTIVO (salida $rc)."
}
trap al_salir EXIT
trap 'MOTIVO="interrumpido por una señal"; exit 143' INT TERM HUP
fallo() { MOTIVO=$1; log "ERROR: $1"; exit 1; }
trap 'fallo "línea $LINENO (código $?)"' ERR

# Una sola ejecución a la vez
exec 9>"${INNOVAPP_LOCK:-/run/innovapp-backup.lock}"
flock -n 9 || { EXITO=1; log "ERROR: ya hay otro backup en curso"; exit 1; }

install -d -o root -g "$GRUPO" -m 750 "$DEST" "$DEST/db" "$DEST/fac" "$DEST/storage"
TMP=$(mktemp -d "$DEST/.tmp.XXXXXX")   # 700: los ficheros en claro solo existen aquí
log "=== Inicio backup $TS ==="

CIFRAR=0; EXT=""; DESTINATARIOS=()
PUBLICA=$(env_valor BACKUP_AGE_RECIPIENT)
if [ -n "$PUBLICA" ] && command -v age >/dev/null; then
  CIFRAR=1; EXT=.age; DESTINATARIOS=(-r "$PUBLICA")
  SERVIDOR=$(age-keygen -y "$CLAVE_PRUEBA" 2>/dev/null || true)
  if [ -n "$SERVIDOR" ]; then DESTINATARIOS+=(-r "$SERVIDOR"); else log "AVISO: no hay clave del servidor ($CLAVE_PRUEBA)"; fi
else
  log "AVISO: falta BACKUP_AGE_RECIPIENT o age: la copia se hace SIN CIFRAR"
fi
NUEVOS=()
guardar() { # guardar <fichero en claro> <ruta relativa sin .age>
  local final="$DEST/$2$EXT"
  if [ "$CIFRAR" = 1 ]; then age "${DESTINATARIOS[@]}" -o "$final.tmp" "$1"; else cp "$1" "$final.tmp"; fi
  mv "$final.tmp" "$final"; rm -f "$1"
  chgrp "$GRUPO" "$final"; chmod 640 "$final"
  NUEVOS+=("$2$EXT")
}

# Credenciales desde .env. La contraseña puede contener '@': se separa por la ÚLTIMA '@'.
URL=$(grep -E '^DATABASE_URL=' "$APP_DIR/.env" | cut -d= -f2- | tr -d '"')
REST=${URL#postgresql://}; CRED=${REST%@*}; HOSTPART=${REST##*@}; PORTDB=${HOSTPART#*:}
export PGUSER=${CRED%%:*} PGPASSWORD=${CRED#*:} PGHOST=${HOSTPART%%:*} PGPORT=${PORTDB%%/*}
PGDATABASE=${PORTDB#*/}; PGDATABASE=${PGDATABASE%%\?*}; export PGDATABASE

# 1. Base de datos (formato custom: comprimido y restaurable por tablas)
DUMP="$TMP/${PGDATABASE}_${TS}.dump"
pg_dump --format=custom --compress=9 --no-owner --file="$DUMP"
pg_restore --list "$DUMP" > /dev/null || fallo "el volcado no es legible"
TABLAS_FAC=$(pg_restore --list "$DUMP" | grep -c ' TABLE DATA public fac_' || true)
[ "$TABLAS_FAC" -ge 10 ] || fallo "el volcado solo contiene $TABLAS_FAC tablas fac_ (se esperaban 10)"
log "BD: $(basename "$DUMP")$EXT ($(du -h "$DUMP" | cut -f1), $TABLAS_FAC tablas fac_)"
guardar "$DUMP" "db/$(basename "$DUMP")"

# 1b. Solo facturación: tablas fac_* (para la descarga habitual; se restaura sobre innovapp_db)
FAC="$TMP/innovapp_fac_${TS}.dump"
pg_dump --format=custom --compress=9 --no-owner --table='public.fac_*' --file="$FAC"
TABLAS=$(pg_restore --list "$FAC" | grep -c ' TABLE DATA public fac_' || true)
[ "$TABLAS" -ge 10 ] || fallo "el volcado de facturación solo contiene $TABLAS tablas fac_"
log "Facturación: $(basename "$FAC")$EXT ($(du -h "$FAC" | cut -f1))"
guardar "$FAC" "fac/$(basename "$FAC")"

# 2. Archivos de facturación y 2b. PDFs de las campañas de la newsletter
for carpeta in facturacion newsletter; do
  TAR="$TMP/storage_${carpeta}_${TS}.tar.gz"
  mkdir -p "$APP_DIR/storage/$carpeta"
  tar -czf "$TAR" -C "$APP_DIR/storage" "$carpeta"
  tar -tzf "$TAR" > /dev/null || fallo "el tar de $carpeta no es legible"
  log "Archivos $carpeta: $(basename "$TAR")$EXT ($(du -h "$TAR" | cut -f1), $(tar -tzf "$TAR" | grep -vc '/$' || true) archivos)"
  guardar "$TAR" "storage/$(basename "$TAR")"
done

# 2c. Archivo fiscal: solo lo que hay que conservar de las facturas (sin notas, correos, teléfonos, eventos ni la ficha de clientes)
HOY=${INNOVAPP_HOY:-$(date +%F)}; ANIO=${HOY:0:4}; MES_HOY=${HOY:5:2}
CONSERVAR_DIAS=2192   # 6 años
consulta() { psql -X -q -v ON_ERROR_STOP=1 -c "COPY ($1) TO STDOUT WITH CSV HEADER"; }
valores() { psql -X -q -At -F $'\t' -v ON_ERROR_STOP=1 -c "$1"; }
copiar_adjunto() { # <número o proveedor> <ruta en storage/facturacion> <carpeta destino>
  if [ -n "$2" ] && [[ $2 != *..* ]] && [ -f "$APP_DIR/storage/facturacion/$2" ]; then cp "$APP_DIR/storage/facturacion/$2" "$3/$(tr -c 'A-Za-z0-9._-' '_' <<<"$1" | head -c 80)__${2##*/}"
  else echo "$1" >> "$SIN_FICHERO"; fi
}
archivo_facturas() { # <ejercicio>
  local a=$1 d emit recib vf n ruta quien final
  ls "$DEST/archivo/facturas_${a}_corte-${ANIO}${MES_HOY}"*.age >/dev/null 2>&1 && return 0
  emit="from fac_facturas f where f.estado <> 'borrador' and extract(year from f.fecha_expedicion) = $a"
  recib="from fac_gastos g where g.estado = 'registrado' and (extract(year from g.fecha) = $a or extract(year from g.fecha_registro) = $a)"
  vf="from fac_registros_verifactu r where r.factura_id in (select f.id $emit)"
  n=$(valores "select (select count(*) $emit) + (select count(*) $recib)")
  [ "$n" -gt 0 ] || return 0
  d="$TMP/archivo/facturas_$a"; SIN_FICHERO="$TMP/archivo/sin-fichero-$a"; : > "$SIN_FICHERO" 2>/dev/null || { mkdir -p "$TMP/archivo"; : > "$SIN_FICHERO"; }
  mkdir -p "$d/emitidas/pdf" "$d/recibidas/adjuntos" "$d/verifactu"
  consulta "select f.num_serie_factura, f.tipo_factura, f.fecha_expedicion, f.fecha_operacion, f.estado, f.descripcion_operacion, f.base_imponible, f.cuota_iva, f.importe_total, f.tipo_retencion, f.cuota_retencion, f.liquido_a_cobrar, f.fecha_pago, f.tipo_rectificacion, f.motivo_rectificacion, f.base_rectificada, f.cuota_rectificada, f.modo_verifactu, f.emisor_snapshot, f.cliente_snapshot::jsonb - 'email' - 'telefono' - 'id' as destinatario $emit order by f.fecha_expedicion, f.num_serie_factura" > "$d/emitidas/facturas.csv"
  consulta "select f.num_serie_factura, l.orden, l.descripcion, l.cantidad, l.precio_unitario, l.descuento_pct, l.tipo_iva, l.clave_regimen, l.calificacion, l.operacion_exenta, l.base, l.cuota from fac_lineas l join fac_facturas f on f.id = l.factura_id where l.factura_id in (select f.id $emit) order by f.num_serie_factura, l.orden" > "$d/emitidas/lineas.csv"
  consulta "select g.proveedor, g.proveedor_nif, g.proveedor_pais, g.numero, g.fecha, g.fecha_registro, g.concepto, g.categoria, g.base_imponible, g.tipo_iva, g.cuota_iva, g.tipo_retencion, g.cuota_retencion, g.total, g.deducible_pct, g.iva_deducible $recib order by g.fecha, g.proveedor" > "$d/recibidas/gastos.csv"
  consulta "select r.tipo_registro, r.id_emisor_factura, r.num_serie_factura, r.fecha_expedicion_factura, r.tipo_factura, r.cuota_total, r.importe_total, r.primer_registro, r.huella_anterior, r.huella, r.fecha_hora_huso_gen_registro, r.cadena_huella, r.estado_envio, r.csv_aeat, r.respuesta_aeat, r.enviado_at, r.xml $vf order by r.created_at" > "$d/verifactu/registros.csv"
  valores "select f.num_serie_factura, coalesce(f.pdf_path, '') $emit" > "$TMP/archivo/pdfs"
  while IFS=$'\t' read -r quien ruta; do copiar_adjunto "$quien" "$ruta" "$d/emitidas/pdf"; done < "$TMP/archivo/pdfs"
  valores "select replace(g.proveedor || ' ' || coalesce(g.numero, ''), chr(9), ' '), coalesce(g.adjunto_path, '') $recib" > "$TMP/archivo/adjuntos"
  while IFS=$'\t' read -r quien ruta; do copiar_adjunto "$quien" "$ruta" "$d/recibidas/adjuntos"; done < "$TMP/archivo/adjuntos"
  {
    echo "innovapp · facturas del ejercicio $a (corte del $HOY). Conservar 6 años."
    echo "Emitidas: $(valores "select count(*) $emit") · Recibidas: $(valores "select count(*) $recib") · Registros Verifactu: $(valores "select count(*) $vf")"
    echo "Contiene datos personales (los que figuran en las facturas)."
    if [ -s "$SIN_FICHERO" ]; then echo; echo "SIN FICHERO (están en el CSV, pero no hay PDF o adjunto):"; sed 's/^/  /' "$SIN_FICHERO"; fi
  } > "$d/LEEME.txt"
  (cd "$d" && find . -type f ! -name MANIFIESTO.sha256 -print0 | sort -z | xargs -0 sha256sum > MANIFIESTO.sha256)
  tar -czf "$TMP/archivo/f.tar.gz" -C "$TMP/archivo" "facturas_$a"
  install -d -o root -g "$GRUPO" -m 750 "$DEST/archivo"
  final="$DEST/archivo/facturas_${a}_corte-${HOY//-/}_${TS#*_}.tar.gz.age"
  age "${DESTINATARIOS[@]}" -o "$final.tmp" "$TMP/archivo/f.tar.gz"
  mv "$final.tmp" "$final"; chgrp "$GRUPO" "$final"; chmod 640 "$final"
  log "Archivo fiscal $a: ${final##*/} ($(du -h "$final" | cut -f1); sin fichero: $(wc -l < "$SIN_FICHERO"))"
  rm -rf "$d" "$TMP/archivo/f.tar.gz"
}
if [ "$CIFRAR" = 1 ]; then
  EJERCICIOS=("$ANIO"); if [ "$((10#$MES_HOY))" -le 4 ]; then EJERCICIOS+=("$((ANIO - 1))"); fi
  for a in "${EJERCICIOS[@]}"; do
    # En un subshell: si falla, avisa, pero la copia y la subida siguen
    set +e; ( set -e; archivo_facturas "$a" ); rc=$?; set -e
    [ "$rc" = 0 ] || alerta "El archivo fiscal $a ha FALLADO" "La copia diaria sigue, pero no se ha generado el archivo de facturas de $a."
  done
  if [ -d "$DEST/archivo" ]; then find "$DEST/archivo" -type f -name '*.age' -mtime +$CONSERVAR_DIAS -delete; fi
else
  log "AVISO: sin cifrado no se genera el archivo fiscal"
fi

# 3. Sumas de control
( cd "$DEST" && sha256sum "${NUEVOS[@]}" >> "$DEST/SHA256SUMS" )
chgrp "$GRUPO" "$DEST/SHA256SUMS"; chmod 640 "$DEST/SHA256SUMS"

# 4. Rotación
BORRADOS=$(find "$DEST/db" "$DEST/fac" "$DEST/storage" -type f \( -name '*.dump' -o -name '*.tar.gz' -o -name '*.age' \) -mtime +$RETENCION_DIAS -print -delete | wc -l)
find "$DEST/db" "$DEST/fac" "$DEST/storage" -type f -name '*.tmp' -mmin +120 -delete
if [ "$BORRADOS" -gt 0 ]; then
  # Quita del manifiesto las entradas de archivos ya rotados
  ( cd "$DEST" && while read -r suma ruta; do if [ -f "$ruta" ]; then echo "$suma  $ruta"; fi; done < SHA256SUMS > SHA256SUMS.new && mv SHA256SUMS.new SHA256SUMS && chgrp "$GRUPO" SHA256SUMS && chmod 640 SHA256SUMS )
fi
log "Rotación: $BORRADOS archivo(s) de más de $RETENCION_DIAS días eliminados"

# 5. Fuera del servidor: Backblaze B2 por su API S3 (permite Object Lock); configuración solo en variables, sin rclone.conf
RETENCION_DIARIAS=35d; RETENCION_SEMANALES=92d; RETENCION_MENSUALES=366d; RETENCION_FISCAL=${CONSERVAR_DIAS}d
EXT_ERROR=""
externo_preparar() {
  command -v rclone >/dev/null 2>&1 || { EXT_ERROR="rclone no está instalado"; return 1; }
  export RCLONE_CONFIG=/dev/null
  DEST_EXT=${INNOVAPP_REMOTO:-}
  [ -n "$DEST_EXT" ] && return 0
  local id key bucket url
  id=$(env_valor B2_KEY_ID); key=$(env_valor B2_APP_KEY); bucket=$(env_valor B2_BUCKET); url=$(env_valor B2_ENDPOINT)
  [ -n "$id" ] && [ -n "$key" ] && [ -n "$bucket" ] && [ -n "$url" ] || { EXT_ERROR="faltan B2_KEY_ID, B2_APP_KEY, B2_BUCKET o B2_ENDPOINT en el .env"; return 1; }
  export RCLONE_CONFIG_B2_TYPE=s3 RCLONE_CONFIG_B2_PROVIDER=Other RCLONE_CONFIG_B2_ENDPOINT="$url" RCLONE_CONFIG_B2_NO_CHECK_BUCKET=true \
    RCLONE_CONFIG_B2_REGION="$(sed -n 's#^https\?://s3\.\([a-z0-9-]*\)\..*#\1#p' <<<"$url")" RCLONE_CONFIG_B2_ACCESS_KEY_ID="$id" RCLONE_CONFIG_B2_SECRET_ACCESS_KEY="$key"
  DEST_EXT="b2:$bucket"
}
ext_rclone() { timeout 1800 rclone "$@" --retries 3 --contimeout 30s --timeout 5m 2>>"$LOG"; }
ext_subir() { # <copy|copyto> <origen> <destino> <retención> [filtros]: nunca sobrescribe
  local modo=$1 origen=$2 destino=$3 dias=$4; shift 4
  ext_rclone "$modo" "$origen" "$DEST_EXT/$destino" --ignore-existing --s3-object-lock-mode GOVERNANCE --s3-object-lock-retain-until-date "$dias" "$@"
}
subir_externo() {
  [ "$CIFRAR" = 1 ] || { EXT_ERROR="la copia no está cifrada y sin cifrar no se sube nada"; return 1; }
  externo_preparar || return 1
  # diarias: todo lo cifrado que falte (también lo de un día en que la subida fallara)
  ext_subir copy "$DEST" diarias "$RETENCION_DIARIAS" --include 'db/*.age' --include 'fac/*.age' --include 'storage/*.age' || { EXT_ERROR="no se pudieron subir las copias diarias"; return 1; }
  local lista rel nombre clase semana mes
  lista=$(ext_rclone lsf -R --files-only "$DEST_EXT") || { EXT_ERROR="no se pudo listar el destino externo"; return 1; }
  semana=$(date +%G-W%V); mes=$(date +%Y-%m)
  for rel in "${NUEVOS[@]}"; do
    nombre=${rel##*/}; clase=${nombre%_????????_??????.*}
    grep -q "^semanales/$semana/${clase}_[0-9]" <<<"$lista" || ext_subir copyto "$DEST/$rel" "semanales/$semana/$nombre" "$RETENCION_SEMANALES" || { EXT_ERROR="no se pudo subir la copia semanal"; return 1; }
    grep -q "^mensuales/$mes/${clase}_[0-9]" <<<"$lista" || ext_subir copyto "$DEST/$rel" "mensuales/$mes/$nombre" "$RETENCION_MENSUALES" || { EXT_ERROR="no se pudo subir la copia mensual"; return 1; }
    # Cierre del año (primera copia de enero), 6 años: solo facturación y sus PDFs; el volcado completo no
    if [ "$MES_HOY" = 01 ] && { [ "$clase" = innovapp_fac ] || [ "$clase" = storage_facturacion ]; }; then
      grep -q "^anual/$((ANIO - 1))/${clase}_[0-9]" <<<"$lista" || ext_subir copyto "$DEST/$rel" "anual/$((ANIO - 1))/$nombre" "$RETENCION_FISCAL" || { EXT_ERROR="no se pudo subir la copia de cierre del año"; return 1; }
    fi
  done
  if [ -d "$DEST/archivo" ]; then
    ext_subir copy "$DEST/archivo" archivo "$RETENCION_FISCAL" --include '*.age' || { EXT_ERROR="no se pudo subir el archivo fiscal"; return 1; }
  fi
}
# Baja de B2 la última copia, la descifra con la clave del servidor, restaura la BD en una BD temporal y lee los tar
comprobar_externo() {
  local ultima marca d="$TMP/externo" f n
  ultima=$(ext_rclone lsf "$DEST_EXT/diarias/db" --include '*.age' | sort | tail -1) || true
  [ -n "$ultima" ] || { EXT_ERROR="no hay copias en el destino externo"; return 1; }
  marca=${ultima%.dump.age}; marca=${marca: -15}
  ext_rclone copy "$DEST_EXT/diarias" "$d" --include "db/*_$marca.*" --include "storage/*_$marca.*" || { EXT_ERROR="no se pudo bajar la copia"; return 1; }
  age -d -i "$CLAVE_PRUEBA" -o "$TMP/restaurar.dump" "$d/db/$ultima" 2>>"$LOG" || { EXT_ERROR="no se pudo descifrar $ultima con la clave del servidor"; return 1; }
  BD_PRUEBA="innovapp_rest_$(date +%s)"
  como_postgres "createdb $BD_PRUEBA" 2>>"$LOG" || { EXT_ERROR="no se pudo crear la BD temporal"; return 1; }
  como_postgres "pg_restore --no-owner --no-acl --exit-on-error -d $BD_PRUEBA" < "$TMP/restaurar.dump" 2>>"$LOG" || { EXT_ERROR="pg_restore ha fallado con $ultima"; return 1; }
  n=$(como_postgres "psql -d $BD_PRUEBA -Atc \"select count(*) from information_schema.tables where table_schema='public' and table_name like 'fac\\_%'\"" 2>>"$LOG") || true
  [ "${n:-0}" -ge 10 ] || { EXT_ERROR="la BD restaurada solo tiene ${n:-0} tablas fac_"; return 1; }
  como_postgres "dropdb $BD_PRUEBA" 2>>"$LOG" || true; BD_PRUEBA=""; rm -f "$TMP/restaurar.dump"
  for f in "$d"/storage/*.age; do
    ( set -o pipefail; age -d -i "$CLAVE_PRUEBA" "$f" | tar -tz >/dev/null ) 2>>"$LOG" || { EXT_ERROR="no se puede abrir ${f##*/}"; return 1; }
  done
  log "Comprobación externa OK: $ultima bajada, descifrada y restaurada ($n tablas fac_)"
}

if [ "$(env_valor BACKUP_EXTERNO)" = si ]; then
  if ! subir_externo; then
    alerta "La copia fuera del servidor ha FALLADO" "La copia local está hecha, pero no ha salido del servidor: $EXT_ERROR."
  else
    log "Copia remota: OK"
    if [ "${INNOVAPP_PRUEBA_EXTERNA:-}" = si ] || { [ "$(date +%u)" = 7 ] && [ "$((10#$(date +%d)))" -le 7 ]; }; then
      comprobar_externo || alerta "La copia externa NO se puede recuperar" "$EXT_ERROR."
    fi
  fi
else
  log "Copia remota: desactivada (BACKUP_EXTERNO)"
fi

EXITO=1   # la copia local está completa; un fallo de lo externo ya ha avisado arriba
log "=== Fin backup $TS ==="
echo "BACKUP_TS=$TS"
