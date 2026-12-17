import formidable from 'formidable'
import { NextApiRequest } from 'next'
import { adminApi, texto } from '../../../../lib/facturacion/api'
import { FacturacionError } from '../../../../lib/facturacion/errores'
import { MAX_MB, guardarPdf, pdfDeCampana } from '../../../../lib/captacion/archivos'
import { servirPdf } from '../../../../lib/captacion/servirPdf'

export const config = { api: { bodyParser: false } }

function leerPdf(req: NextApiRequest): Promise<formidable.File> {
  const form = formidable({ maxFileSize: MAX_MB * 1024 * 1024, maxFiles: 1 })
  return new Promise((ok, ko) => form.parse(req, (e, _campos, archivos) => {
    if (e) return ko(new FacturacionError('DATOS_INVALIDOS', /maxFileSize|exceeded/i.test(String(e.message)) ? `El archivo supera el máximo de ${MAX_MB} MB` : 'No se ha podido leer el archivo'))
    const f = archivos.archivo?.[0]
    f ? ok(f) : ko(new FacturacionError('DATOS_INVALIDOS', 'Falta el archivo'))
  }))
}

// PDF que entrega una campaña: GET lo muestra, POST (multipart, «archivo») lo sube o sustituye.
export default adminApi({
  GET: async (req, res) => {
    const a = await pdfDeCampana(texto(req.query.campana))
    if (!a) return res.status(404).json({ error: 'Aún no hay PDF' })
    await servirPdf(res, a, true)
  },
  POST: async (req, _res, actor) => {
    const a = await guardarPdf(texto(req.query.campana), await leerPdf(req), actor.usuario)
    return { nombre: a.nombre, bytes: a.bytes }
  },
})
