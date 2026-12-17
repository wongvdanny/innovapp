import { randomBytes } from 'crypto'
import type { NextApiRequest, NextApiResponse } from 'next'
import { prisma } from '../../../lib/prisma'
import { clientIp, rateLimited } from '../../../lib/formulario-publico'
import { CONTACT_EMAIL } from '../../../lib/constants'
import { ACERTIJOS, normalizarMedio } from '../../../lib/captacion/config'
import { COMPRAS, TEXTO_NOVEDADES, TEXTO_PRIVACIDAD, validarSolicitud } from '../../../lib/captacion/acertijos'
import { pdfDeCampana } from '../../../lib/captacion/archivos'
import { sendSolucionario } from '../../../lib/email'
import { altaPublica } from '../../../lib/newsletter/suscriptores'

// Formulario de /acertijos-s1: guarda el registro y envía el enlace personal al PDF de respuestas.
// Repetir con el mismo email reenvía el enlace (como mucho cada 2 min) sin decir que ya existía.
const ESPERA_REENVIO_MS = 2 * 60 * 1000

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

  const fallo = `No hemos podido enviarte el correo. Inténtalo de nuevo en unos minutos o escríbenos a ${CONTACT_EMAIL}.`
  const consentimiento_texto = [TEXTO_PRIVACIDAD, ...(v.novedades ? [TEXTO_NOVEDADES] : [])].join('\n')
  let registro
  try {
    registro = await prisma.captacion_registros.upsert({
      where: { campana_email: { campana: ACERTIJOS, email: v.email } },
      create: {
        campana: ACERTIJOS, medio: normalizarMedio(b.medio), nombre: v.nombre, email: v.email,
        datos: v.compra ? { compra: COMPRAS[v.compra] } : {}, novedades: v.novedades, consentimiento_texto,
        ip, user_agent: String(req.headers['user-agent'] ?? '').slice(0, 300) || null, token: randomBytes(32).toString('hex'),
      },
      // Ya registrado: se conserva el registro original; solo puede añadir las novedades
      update: v.novedades ? { novedades: true, consentimiento_texto } : {},
    })
  } catch (e) {
    console.error('[api/captacion/acertijos] no se ha podido guardar:', e)
    return res.status(500).json({ error: `No se ha podido guardar el registro. Inténtalo de nuevo en unos minutos o escríbenos a ${CONTACT_EMAIL}.` })
  }

  if (!registro.enviado_at || Date.now() - registro.enviado_at.getTime() > ESPERA_REENVIO_MS) {
    try {
      if (!(await pdfDeCampana(ACERTIJOS))) throw new Error('falta subir el PDF en /admin/captacion')
      await sendSolucionario(registro)
      await prisma.captacion_registros.update({ where: { id: registro.id }, data: { enviado_at: new Date() } })
    } catch (e) {
      // El registro queda guardado: desde el panel se puede reenviar
      console.error('[api/captacion/acertijos] fallo al enviar el solucionario:', e)
      return res.status(502).json({ error: fallo })
    }
  }

  // Doble opt-in de la newsletter. Si falla, la persona ya tiene su solucionario: no se le muestra error.
  if (v.novedades) {
    try {
      await altaPublica({ email: v.email, nombre: v.nombre, sector: 'lectores' }, ip, { texto: TEXTO_NOVEDADES, via: ACERTIJOS })
    } catch (e) {
      console.error('[api/captacion/acertijos] fallo en el alta de novedades:', e)
    }
  }
  return res.status(200).json({ ok: true })
}
