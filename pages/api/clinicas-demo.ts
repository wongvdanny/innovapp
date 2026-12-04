import type { NextApiRequest, NextApiResponse } from 'next'
import { Resend } from 'resend'
import { CONTACT_EMAIL } from '../../lib/constants'
import { EMAIL_RE, clientIp, rateLimited, recaptchaValido } from '../../lib/formulario-publico'
import { LICENCIAS_CLINICA, PROFESIONALES_CLINICA, SECTORES_CLINICA } from '../../lib/clinicas-sectores'

// Solicitudes de demostración de Innovapp Clínica (/clinicas#demo y subpáginas por sector).
// Mismas protecciones que /api/contacto: honeypot, rate limit y reCAPTCHA.
const resend = new Resend(process.env.RESEND_API_KEY)
const FROM = process.env.RESEND_FROM ?? 'innovapp <onboarding@resend.dev>'

const SECTORES = SECTORES_CLINICA.map(s => s.nombre)

const escapar = (v: string) =>
  v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const texto = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max)

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Método no permitido' })
  }

  const body = (req.body ?? {}) as Record<string, unknown>
  // Bot: honeypot relleno -> fingimos éxito sin enviar nada
  if (texto(body.website, 200)) return res.status(200).json({ ok: true })

  const nombre = texto(body.nombre, 200)
  const centro = texto(body.centro, 200)
  const sector = texto(body.sector, 100)
  const profesionales = texto(body.profesionales, 20)
  const licenciaRaw = texto(body.licencia, 20)
  const telefono = texto(body.telefono, 40)
  const email = texto(body.email, 200)
  const mensaje = String(body.mensaje ?? '').trim()
  const privacidad = body.privacidad === true
  const comerciales = body.comerciales === true
  const pagina = texto(body.pagina, 200)
  const recaptchaToken = texto(body.recaptchaToken, 4000)

  if (!nombre || !centro || !telefono || !email) {
    return res.status(400).json({ error: 'Nombre, centro, teléfono y email son obligatorios.' })
  }
  if (!SECTORES.includes(sector)) return res.status(400).json({ error: 'Elige el sector de tu centro.' })
  if (!(PROFESIONALES_CLINICA as readonly string[]).includes(profesionales)) {
    return res.status(400).json({ error: 'Indica cuántos profesionales sois.' })
  }
  const licencia = (LICENCIAS_CLINICA as readonly string[]).includes(licenciaRaw) ? licenciaRaw : ''
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'El email no tiene un formato válido.' })
  if (mensaje.length > 5000) return res.status(400).json({ error: 'El mensaje es demasiado largo.' })
  if (!privacidad) return res.status(400).json({ error: 'Debes aceptar la política de privacidad.' })

  const ip = clientIp(req)
  if (rateLimited(ip)) {
    return res.status(429).json({ error: 'Demasiados envíos. Inténtalo de nuevo en unos minutos.' })
  }
  if (!(await recaptchaValido(recaptchaToken, ip))) {
    return res.status(400).json({ error: 'No se ha podido verificar que no eres un robot. Recarga la página e inténtalo de nuevo.' })
  }

  const fila = (etiqueta: string, valor: string) =>
    valor
      ? `<tr><td style="padding:6px 0;font-size:13px;color:#6b7280;width:190px;vertical-align:top">${etiqueta}</td><td style="font-size:14px;color:#1e1e1e;white-space:pre-wrap">${escapar(valor)}</td></tr>`
      : ''
  const ahora = new Date().toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })

  try {
    const { error } = await resend.emails.send({
      from: FROM,
      to: CONTACT_EMAIL,
      replyTo: email,
      subject: `Demo Innovapp Clínica — ${sector} — ${centro}`,
      html: `
      <div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;padding:32px">
        <h2 style="font-size:18px;color:#1e1e1e;margin:0 0 4px">Solicitud de demostración de Innovapp Clínica</h2>
        <p style="font-size:13px;color:#6b7280;margin:0 0 20px">Desde ${escapar(pagina || 'innovapp.es/clinicas')} · ${escapar(ahora)}</p>
        <table style="width:100%;border-collapse:collapse">
          ${fila('Nombre', nombre)}
          ${fila('Centro', centro)}
          ${fila('Sector', sector)}
          ${fila('Profesionales', profesionales)}
          ${fila('Licencia de interés', licencia || 'Sin indicar')}
          ${fila('Teléfono', telefono)}
          ${fila('Email', email)}
          ${fila('Mensaje', mensaje)}
          ${fila('Política de privacidad', `Aceptada (${ahora})`)}
          ${fila('Comunicaciones comerciales', comerciales ? 'Sí, las acepta' : 'No')}
        </table>
      </div>`,
    })
    // El SDK de Resend no lanza en errores de API: hay que mirar el campo `error`.
    if (error) throw new Error(`Resend: ${error.name} — ${error.message}`)
    return res.status(200).json({ ok: true })
  } catch (err) {
    console.error('[api/clinicas-demo] fallo al enviar email:', err)
    return res.status(500).json({ error: 'No se ha podido enviar la solicitud. Inténtalo más tarde.' })
  }
}
