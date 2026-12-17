import type { NextApiRequest, NextApiResponse } from 'next'
import { prisma } from '../../../lib/prisma'
import { pdfDeCampana } from '../../../lib/captacion/archivos'
import { servirPdf } from '../../../lib/captacion/servirPdf'

// Enlace personal del email: descarga el PDF actual de la campaña y cuenta la descarga.
// Es una ruta de API (sin GTM): el token no llega a Analytics.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).end()
  }
  const token = String(req.query.t ?? '')
  const r = /^[0-9a-f]{64}$/.test(token) ? await prisma.captacion_registros.findUnique({ where: { token } }) : null
  if (!r) return res.redirect(302, '/acertijos-s1?enlace=invalido')
  const a = await pdfDeCampana(r.campana)
  if (!a) return res.redirect(302, '/acertijos-s1?enlace=sin-archivo')
  await prisma.captacion_registros.update({ where: { id: r.id }, data: { descargas: { increment: 1 }, descargado_at: new Date() } })
  return servirPdf(res, a)
}
