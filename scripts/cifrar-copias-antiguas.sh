#!/bin/bash
# Cifra con age las copias de innovapp que siguen en claro (una sola vez). Cada original se borra solo después de descifrar
# su .age con la clave del servidor y comprobar que es idéntico byte a byte. Al final rehace SHA256SUMS.
#   scripts/cifrar-copias-antiguas.sh            (como root, con el panel y el script de copias nuevos ya instalados)
set -euo pipefail
DEST=${INNOVAPP_DEST:-/var/backups/innovapp}
CLAVE=${INNOVAPP_CLAVE:-/etc/innovapp/restore.key}
PUBLICA=$(sed -n 's/^BACKUP_AGE_RECIPIENT=//p' "${INNOVAPP_APP:-/var/www/innovapp}/.env" | tail -1)
[ -n "$PUBLICA" ] || { echo "Falta BACKUP_AGE_RECIPIENT en el .env"; exit 1; }
SERVIDOR=$(age-keygen -y "$CLAVE")
n=0
while IFS= read -r -d '' f; do
  age -r "$PUBLICA" -r "$SERVIDOR" -o "$f.age.tmp" "$f"
  age -d -i "$CLAVE" "$f.age.tmp" | cmp - "$f" || { echo "ERROR: $f no coincide al descifrar; no se borra"; rm -f "$f.age.tmp"; exit 1; }
  chown --reference="$f" "$f.age.tmp"; chmod --reference="$f" "$f.age.tmp"; touch -r "$f" "$f.age.tmp"   # la rotación va por fecha
  mv "$f.age.tmp" "$f.age"; rm "$f"; n=$((n + 1))
done < <(find "$DEST/db" "$DEST/fac" "$DEST/storage" -type f \( -name '*.dump' -o -name '*.tar.gz' \) -print0)
( cd "$DEST" && find db fac storage -type f -name '*.age' | sort | xargs -r sha256sum > SHA256SUMS.new && mv SHA256SUMS.new SHA256SUMS && chmod 640 SHA256SUMS && chgrp innovapp-bk SHA256SUMS )
echo "Cifradas: $n. Quedan en claro: $(find "$DEST/db" "$DEST/fac" "$DEST/storage" -type f \( -name '*.dump' -o -name '*.tar.gz' \) | wc -l)"
