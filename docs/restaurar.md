# innovapp: copias de seguridad y restauración

## Qué se copia
Cada noche a las 03:30 (`/usr/local/sbin/innovapp-backup`, fuente en `scripts/backup-innovapp.sh`), en `/var/backups/innovapp/`:

| Fichero | Contenido |
|---|---|
| `db/innovapp_db_<marca>.dump.age` | base de datos completa de innovapp |
| `fac/innovapp_fac_<marca>.dump.age` | solo las tablas de facturación `fac_*` |
| `storage/storage_facturacion_<marca>.tar.gz.age` | PDFs de facturas, adjuntos de gastos, logo |
| `storage/storage_newsletter_<marca>.tar.gz.age` | PDFs de campañas |

| `archivo/facturas_<año>_corte-<fecha>_<hora>.tar.gz.age` | **archivo fiscal** (6 años): facturas emitidas y recibidas y registros Verifactu |

**Archivo fiscal.** Se genera en la primera copia de cada mes (de enero a abril, también el del año anterior, para recoger lo registrado tarde).
Contiene, por ejercicio: `emitidas/` (CSV de facturas y líneas, y los PDF), `recibidas/` (CSV de gastos *registrados* y sus adjuntos),
`verifactu/registros.csv` (huellas, cadena y XML), `LEEME.txt` (con lo que **no tiene PDF o adjunto**) y `MANIFIESTO.sha256`. No lleva correos,
teléfonos, notas, eventos ni la ficha de clientes. Para abrirlo no hace falta la base de datos: `age -d -i clave-privada.txt fichero.age | tar -xz`.

**NO se copia:** el `.env`; `storage/leads`, `storage/originales`; lo que esté en `public/` sin commit en git; ni las bases de datos de otros proyectos.

## Cifrado
Dos destinatarios age: `BACKUP_AGE_RECIPIENT` del `.env` (tu clave; la privada **no** está en el servidor) y `/etc/innovapp/restore.key`
(root, 600; solo para comprobar que lo guardado se abre, y nunca se copia con las copias). En un servidor nuevo:
`install -d -m 700 /etc/innovapp && age-keygen -o /etc/innovapp/restore.key && chmod 600 /etc/innovapp/restore.key`

## Fuera del servidor: Backblaze B2 (EU Central) con Object Lock
Suben solo los `.age`: `diarias/` (35 días), `semanales/<semana>/` (3 meses), `mensuales/<mes>/` (12 meses), en modo **governance**.
El servidor no borra nada.
A **6 años** (obligación de conservar la facturación): `archivo/` y `anual/<año>/` (volcado de facturación y PDFs al cerrar el año: se sube con la
primera copia de enero). El volcado **completo** de la base de datos nunca se conserva más de 12 meses. El primer domingo de cada mes se baja la última copia, se descifra y se restaura en una BD temporal.

Puesta en marcha:
1. Bucket propio (distinto del de clinica), privado, EU Central, con **Object Lock** activado.
2. Reglas de ciclo de vida: `diarias/` ocultar a los 35 días y borrar 1 día después; `semanales/` 92 + 1; `mensuales/` 366 + 1; `archivo/` 2192 + 1; `anual/` 2192 + 1; `comprobacion/` 2 + 1.
3. Clave limitada al bucket y sin borrado (desde tu ordenador, tras `b2 account authorize`):
   `b2 key create --bucket <bucket> innovapp-servidor listBuckets,listFiles,readFiles,writeFiles,readFileRetentions,writeFileRetentions`
4. En `/var/www/innovapp/.env`: `B2_KEY_ID`, `B2_APP_KEY`, `B2_BUCKET`, `B2_ENDPOINT=https://s3.eu-central-003.backblazeb2.com`.
5. `/var/www/clinica/current/scripts/b2-comprobar.sh /var/www/innovapp/.env`
6. `BACKUP_EXTERNO=si`, lanzar `sudo /usr/local/sbin/innovapp-backup` y ver «Copia remota: OK» en `/var/log/innovapp-backup.log`.
   Para probar ya la recuperación: `INNOVAPP_PRUEBA_EXTERNA=si /usr/local/sbin/innovapp-backup` (como root).

## Si el VPS desaparece: restaurar desde B2
Hace falta tener **fuera del servidor**: tu **clave privada age**, una copia del **`.env`** en el gestor de contraseñas, el acceso a Backblaze y al repositorio de GitHub.

**Qué descargar** (web de B2): de `diarias/db/` y `diarias/storage/`, los ficheros más recientes **con la misma marca de fecha y hora**
(`innovapp_db_…`, `storage_facturacion_…`, `storage_newsletter_…`). Si hay que ir más atrás, `semanales/` o `mensuales/`.

**Orden:**
```bash
# 1. Sistema: Node, PostgreSQL 14 o superior, Apache, pm2, age, rclone
# 2. Código (rama main) y dependencias en /var/www/innovapp:  git clone … && npm ci && npx prisma generate
# 3. .env guardado → /var/www/innovapp/.env (chmod 600)
# 4. Descifrar
for f in *.age; do age -d -i clave-privada.txt -o "${f%.age}" "$f"; done
# 5. Base de datos: crear el usuario de DATABASE_URL y la BD, y restaurar
sudo -u postgres createuser -P innovapp_user && sudo -u postgres createdb -O innovapp_user innovapp_db
pg_restore --no-owner --no-acl -d "<DATABASE_URL sin ?schema>" innovapp_db_<marca>.dump
# 6. Archivos
mkdir -p /var/www/innovapp/storage
tar -xzf storage_facturacion_<marca>.tar.gz -C /var/www/innovapp/storage
tar -xzf storage_newsletter_<marca>.tar.gz -C /var/www/innovapp/storage
# 7. Publicar: scripts/deploy.sh (primera vez: npm run build y pm2 start)
# 8. Borrar los ficheros descifrados y la clave privada
```
Después: DNS, vhost de Apache y certificado, cron de las copias (`30 3 * * *`), instalar el script de copias
(`install -o root -g root -m 0755 scripts/backup-innovapp.sh /usr/local/sbin/innovapp-backup`) y una clave de servidor nueva.

## Restaurar desde una copia local
Igual que arriba desde el paso 4, con los ficheros de `/var/backups/innovapp/`. La descarga del panel (Facturación → Copias) trae un `LEEME.txt` con los comandos.
