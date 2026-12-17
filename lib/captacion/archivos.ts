import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import { prisma } from '../prisma'
import { FacturacionError } from '../facturacion/errores'
import { nombreSeguro } from '../newsletter/archivos'

// PDF que entrega una campaña. Se guarda en storage/captacion (fuera de /public y del repo, que es
// público): solo se descarga con el enlace personal de cada registro o desde el panel.
export const MAX_MB = 20
const RAIZ = path.resolve(process.env.CAPTACION_STORAGE_ROOT || path.join(process.cwd(), 'storage', 'captacion'))
const err = (m: string) => new FacturacionError('DATOS_INVALIDOS', m)

export async function guardarPdf(campana: string, f: { filepath: string; originalFilename?: string | null; size: number }, usuario: string) {
  const c = await prisma.captacion_campanas.findUnique({ where: { slug: campana } })
  if (!c?.entrega_pdf) throw err('Esta campaña no entrega ningún PDF')
  const datos = fs.readFileSync(f.filepath)
  if (datos.subarray(0, 5).toString('latin1') !== '%PDF-') throw err('Solo se admiten archivos PDF')
  const ruta = `${campana}-${crypto.randomUUID()}.pdf`
  fs.mkdirSync(RAIZ, { recursive: true })
  fs.writeFileSync(path.join(RAIZ, ruta), datos, { mode: 0o640 })
  const previo = await prisma.captacion_archivos.findUnique({ where: { campana } })
  const nuevo = { nombre: nombreSeguro(f.originalFilename), ruta, bytes: datos.length, subido_por: usuario, subido_at: new Date() }
  const a = await prisma.captacion_archivos.upsert({ where: { campana }, create: { campana, ...nuevo }, update: nuevo })
  if (previo) fs.rmSync(path.join(RAIZ, previo.ruta), { force: true })
  return a
}

/** PDF actual de la campaña, o null si no se ha subido o falta en disco. */
export async function pdfDeCampana(campana: string) {
  const a = await prisma.captacion_archivos.findUnique({ where: { campana } })
  if (!a) return null
  const abs = path.join(RAIZ, a.ruta)
  return abs.startsWith(RAIZ + path.sep) && fs.existsSync(abs) ? { ...a, abs } : null
}
