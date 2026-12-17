import type { NextApiRequest, NextApiResponse } from 'next'
import { prisma } from '../../../lib/prisma'
import { clientIp, rateLimited } from '../../../lib/formulario-publico'
import { CONTACT_EMAIL } from '../../../lib/constants'
import { ACERTIJOS, normalizarMedio } from '../../../lib/captacion/config'
import { COMPRAS, TEXTO_NOVEDADES, TEXTO_PRIVACIDAD, validarSolicitud } from '../../../lib/captacion/acertijos'
import { registrar } from '../../../lib/captacion/registrar'

// Formulario de /acertijos-s1: guarda el registro y envía el enlace personal al PDF de respuestas.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Método no permitido' })
  }
  const b = (req.body ?? {}) as Record<string, unknown>
  // Bot: honeypot relleno → fingimos éxito sin guardar
  if (String(b.website ?? '').trim()) return res.status(200).json({ ok: true })

  const r = validarSolicitud(b)
  if ('error' in r) return res.status(400).json({ error: r.error })
  const v = r.valor
  const ip = clientIp(req)
  if (rateLimited(ip)) return res.status(429).json({ error: 'Demasiados envíos seguidos. Vuelve a probar dentro de 10 minutos.' })

  try {
    const c = await prisma.captacion_campanas.findUniqueOrThrow({ where: { slug: ACERTIJOS } })
    if (!c.activa) return res.status(410).json({ error: `Este formulario está cerrado. Escríbenos a ${CONTACT_EMAIL} y te ayudamos.` })
    const { enviado } = await registrar(c, {
      medio: normalizarMedio(b.medio), nombre: v.nombre, email: v.email, telefono: null,
      datos: v.compra ? { 'Dónde lo compró': COMPRAS[v.compra] } : {}, consentimiento: TEXTO_PRIVACIDAD,
      novedades: v.novedades ? TEXTO_NOVEDADES : null, sector: 'lectores',
      ip, userAgent: String(req.headers['user-agent'] ?? '').slice(0, 300) || null,
    })
    if (!enviado) return res.status(502).json({ error: `No hemos podido enviarte el correo. Inténtalo de nuevo en unos minutos o escríbenos a ${CONTACT_EMAIL}.` })
  } catch (e) {
    console.error('[api/captacion/acertijos]', e)
    return res.status(500).json({ error: `No se ha podido guardar el registro. Inténtalo de nuevo en unos minutos o escríbenos a ${CONTACT_EMAIL}.` })
  }
  return res.status(200).json({ ok: true })
}
