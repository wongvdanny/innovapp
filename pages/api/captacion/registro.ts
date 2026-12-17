import { createHash, timingSafeEqual } from 'crypto'
import type { NextApiRequest, NextApiResponse } from 'next'
import { prisma } from '../../../lib/prisma'
import { clientIp, rateLimited } from '../../../lib/formulario-publico'
import { EMAIL_RE, normalizarEmail } from '../../../lib/newsletter/tipos'
import { camposLibres, normalizarMedio } from '../../../lib/captacion/config'
import { registrar } from '../../../lib/captacion/registrar'

// Entrada única de registros para cualquier campaña creada en /admin/captacion.
//   POST { campana, email y/o telefono, consentimiento, nombre?, medio?, novedades?, textoNovedades?, …lo que sea }
//   consentimiento   texto exacto que aceptó la persona (obligatorio)
//   novedades: true  alta en la newsletter con doble opt-in; exige textoNovedades (el texto de su casilla)
//   cualquier otro campo se guarda tal cual en «datos»
// Desde un formulario de innovapp.es va sin clave (honeypot «website» y límite por IP). Desde otro servidor
// (otra web, Make, Zapier…), con «Authorization: Bearer <clave de la campaña>» y sin límite.

const hash = (s: string) => createHash('sha256').update(s).digest()
const txt = (v: unknown, max: number) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, max) : '') || null

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Método no permitido' })
  }
  const b = (req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {}) as Record<string, unknown>
  const clave = /^Bearer\s+(.+)$/i.exec(req.headers.authorization ?? '')?.[1]
  // Bot: honeypot relleno → fingimos éxito sin guardar
  if (!clave && String(b.website ?? '').trim()) return res.status(200).json({ ok: true })
  const ip = clientIp(req)
  if (!clave && rateLimited(ip)) return res.status(429).json({ error: 'Demasiados envíos seguidos. Vuelve a probar dentro de 10 minutos.' })

  try {
    const c = await prisma.captacion_campanas.findUnique({ where: { slug: txt(b.campana, 60) ?? '' } })
    if (clave && !(c && timingSafeEqual(hash(clave), hash(c.clave)))) return res.status(401).json({ error: 'Campaña o clave incorrecta' })
    if (!c) return res.status(404).json({ error: 'La campaña no existe' })
    if (!c.activa) return res.status(410).json({ error: 'Esta promoción está cerrada.' })

    const email = normalizarEmail(b.email) || null
    const telefono = txt(b.telefono, 40)
    if (email && (!EMAIL_RE.test(email) || email.length > 200)) return res.status(400).json({ error: 'Revisa el email.' })
    if (!email && !telefono) return res.status(400).json({ error: 'Indica un email o un teléfono.' })
    if (c.entrega_pdf && !email) return res.status(400).json({ error: 'Indica un email para enviarte el PDF.' })
    const consentimiento = txt(b.consentimiento, 3000)
    if (!consentimiento) return res.status(400).json({ error: 'Tienes que aceptar la política de privacidad.' })
    const novedades = b.novedades === true ? txt(b.textoNovedades, 1000) : null
    if (b.novedades === true && !novedades) return res.status(400).json({ error: 'Falta textoNovedades: el texto de la casilla de novedades.' })

    const { enviado } = await registrar(c, {
      medio: normalizarMedio(b.medio), nombre: txt(b.nombre, 200), email, telefono, datos: camposLibres(b), consentimiento, novedades,
      // Con clave, la petición viene de un servidor: su IP y navegador no son los de la persona
      ip: clave ? null : ip, userAgent: clave ? null : String(req.headers['user-agent'] ?? '').slice(0, 300) || null,
    })
    if (!enviado) return res.status(502).json({ error: 'Datos guardados, pero no hemos podido enviar el correo. Inténtalo de nuevo en unos minutos.' })
    return res.status(200).json({ ok: true })
  } catch (e) {
    console.error('[api/captacion/registro]', e)
    return res.status(500).json({ error: 'No se ha podido guardar. Inténtalo de nuevo en unos minutos.' })
  }
}
