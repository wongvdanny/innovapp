import { Resend } from 'resend'
import { CONTACT_EMAIL, LEGAL_OWNER, LEGAL_TRADE_NAME, waLink } from './constants'
import { CUOTA_MANTENIMIENTO, DIAS_ACEPTAR, DIAS_MATERIAL, INSTAGRAM_HANDLE, INSTAGRAM_URL, MAX_WEBS, PERMANENCIA_MESES, REMITENTE_PROMO } from './promo/config'
import type { FuenteLead } from '../data/sectores'
import { VAT_RATE, formatEUR, splitVatIncluded } from './pricing'
const resend = new Resend(process.env.RESEND_API_KEY)
const FROM = process.env.RESEND_FROM ?? 'innovapp <onboarding@resend.dev>'

interface ProductEmailConfig {
  displayName: string
  entity: string           // "restaurante", "gimnasio"...
  entityPossessive: string // "tu restaurante", "tu gimnasio"...
  loginUrl: string
  headerGradient: string
  accentGradient: string
  subjectWelcome: string
  headerTitle: string
  extraBlockHtml: (to: string) => string
  steps: string[]
}

const CONFIG_BY_PRODUCT: Record<string, ProductEmailConfig> = {
  servix: {
    displayName: 'Servix',
    entity: 'restaurante',
    entityPossessive: 'tu restaurante',
    loginUrl: 'https://servix.innovapp.es/login',
    headerGradient: 'linear-gradient(135deg,#1a3d4f 0%,#1a6478 60%,#2ab3aa 100%)',
    accentGradient: 'linear-gradient(135deg,#1a6478,#2ab3aa)',
    subjectWelcome: '🎉 ¡Bienvenido a Servix! Tu restaurante está listo',
    headerTitle: '¡Tu restaurante está listo!',
    extraBlockHtml: () => `
        <div style="background:#f5f3ff;border:1px solid #d8b4fe;border-radius:16px;padding:24px;margin-bottom:24px">
          <div style="font-size:12px;font-weight:700;color:#7c3aed;letter-spacing:1px;text-transform:uppercase;margin-bottom:16px">👤 Tu empleado administrador</div>
          <p style="font-size:14px;color:#4a6572;margin:0 0 16px">Hemos creado tu primer empleado administrador con los datos de tu registro. Úsalo para identificarte en el TPV:</p>
          <div style="display:flex;align-items:center;gap:16px;background:white;border-radius:12px;padding:16px 20px;border:1px solid #d8b4fe">
            <div>
              <div style="font-size:12px;color:#88a8b0;margin-bottom:4px">PIN inicial</div>
              <div style="font-size:32px;font-weight:800;letter-spacing:12px;color:#1a2533;font-family:monospace">1234</div>
            </div>
          </div>
          <p style="font-size:12px;color:#7c3aed;background:#ede9fe;border-radius:8px;padding:10px 14px;margin:14px 0 0;font-weight:600">
            🔐 Cambia este PIN desde el panel de empleados tras tu primer acceso por seguridad.
          </p>
        </div>`,
    steps: ['Entra con tu email y contraseña','Crea tus zonas y mesas desde Configuración','Añade tu carta (productos y menús)','¡Empieza a tomar comandas!'],
  },
  gymstack: {
    displayName: 'GymStack',
    entity: 'gimnasio',
    entityPossessive: 'tu gimnasio',
    loginUrl: 'https://gymstack.innovapp.es/login',
    headerGradient: 'linear-gradient(135deg,#3d1a4f 0%,#7c3aed 60%,#a855f7 100%)',
    accentGradient: 'linear-gradient(135deg,#a855f7,#7c3aed)',
    subjectWelcome: '🎉 ¡Bienvenido a GymStack! Tu gimnasio está listo',
    headerTitle: '¡Tu gimnasio está listo!',
    extraBlockHtml: (to: string) => `
        <div style="background:#f5f3ff;border:1px solid #d8b4fe;border-radius:16px;padding:24px;margin-bottom:24px">
          <div style="font-size:12px;font-weight:700;color:#7c3aed;letter-spacing:1px;text-transform:uppercase;margin-bottom:16px">👤 Tu cuenta de administrador</div>
          <p style="font-size:14px;color:#4a6572;margin:0">Hemos creado tu cuenta de administrador con el email <strong>${to}</strong> y la contraseña que elegiste al registrarte. Desde ahí podrás dar de alta a tus socios, clases y empleados.</p>
        </div>`,
    steps: ['Entra con tu email y contraseña','Configura tus horarios y clases','Da de alta a tus primeros socios','¡Empieza a gestionar tu gimnasio!'],
  },
  news: {
    displayName: 'News',
    entity: 'panel',
    entityPossessive: 'tu resumen de noticias',
    loginUrl: 'https://news.innovapp.es/login',
    headerGradient: 'linear-gradient(135deg,#1a1a2e 0%,#3d2b6f 60%,#e6672a 100%)',
    accentGradient: 'linear-gradient(135deg,#3d2b6f,#e6672a)',
    subjectWelcome: '🎉 ¡Bienvenido a News! Tu resumen de noticias está listo',
    headerTitle: '¡Tu resumen de noticias está listo!',
    extraBlockHtml: () => '',
    steps: ['Entra con tu email y contraseña','Escucha tu primer resumen en audio','Revisa el historial de días anteriores','Ajusta tus temas de interés desde Cuenta'],
  },
}
const DEFAULT_CONFIG: ProductEmailConfig = {
  ...CONFIG_BY_PRODUCT.servix,
  displayName: 'innovapp',
  entity: 'negocio',
  entityPossessive: 'tu negocio',
  loginUrl: 'https://innovapp.es/dashboard',
  subjectWelcome: '🎉 ¡Bienvenido a innovapp!',
  headerTitle: '¡Tu cuenta está lista!',
  extraBlockHtml: () => '',
}

export async function sendWelcomeEmail(
  to: string, name: string, planName: string, importe: number,
  planInterval: string, slug: string, billing?: any, productSlug: string = 'servix'
) {
  const cfg = CONFIG_BY_PRODUCT[productSlug] || DEFAULT_CONFIG
  const periodLabel = planInterval === 'yearly' ? 'año' : 'mes'
  // `importe` es lo cobrado (IVA incluido): mismo desglose que la factura del cobro
  const d = splitVatIncluded(importe)
  const filaImporte = (k: string, v: string, fuerte = false) => `
            <tr style="border-top:1px solid #d0eeec">
              <td style="padding:8px 0;font-size:13px;color:#4a6572">${k}</td>
              <td style="font-size:${fuerte ? 15 : 14}px;font-weight:${fuerte ? 800 : 600};color:#1a6478">${v}</td>
            </tr>`
  const filasImporte = d.total > 0
    ? filaImporte('Base imponible', `${formatEUR(d.base)} / ${periodLabel}`) + filaImporte(`IVA (${VAT_RATE} %)`, formatEUR(d.vat)) + filaImporte('Total pagado', `${formatEUR(d.total)} / ${periodLabel}`, true)
    : filaImporte('Importe', 'Gratis', true)
  const billingBlock = billing ? `
    <div style="background:#f8fafb;border:1px solid #eef1f4;border-radius:14px;padding:24px;margin-bottom:20px">
      <div style="font-size:12px;font-weight:700;color:#88a8b0;letter-spacing:1px;text-transform:uppercase;margin-bottom:16px">🧾 Datos de facturación</div>
      <table style="width:100%;border-collapse:collapse">
        ${billing.company ? `<tr><td style="padding:6px 0;font-size:13px;color:#88a8b0;width:140px">Empresa</td><td style="font-size:14px;font-weight:600;color:#1a2533">${billing.company}</td></tr>` : ''}
        ${billing.nif ? `<tr style="border-top:1px solid #eef1f4"><td style="padding:6px 0;font-size:13px;color:#88a8b0">NIF/CIF</td><td style="font-size:14px;font-weight:600;color:#1a2533">${billing.nif}</td></tr>` : ''}
        ${billing.address ? `<tr style="border-top:1px solid #eef1f4"><td style="padding:6px 0;font-size:13px;color:#88a8b0">Dirección</td><td style="font-size:14px;color:#1a2533">${billing.address}, ${billing.zip || ''} ${billing.city || ''}, ${billing.country || ''}</td></tr>` : ''}
      </table>
    </div>` : ''

  const { error } = await resend.emails.send({
    from: FROM, to,
    subject: cfg.subjectWelcome,
    html: `
    <div style="font-family:'Plus Jakarta Sans',sans-serif;max-width:600px;margin:0 auto;background:white;border-radius:20px;overflow:hidden;box-shadow:0 8px 40px rgba(0,0,0,0.10)">

      <!-- Header -->
      <div style="background:${cfg.headerGradient};padding:48px 40px;text-align:center">
        <div style="font-size:48px;margin-bottom:16px">🎉</div>
        <h1 style="color:white;margin:0 0 8px;font-size:28px;font-weight:800">${cfg.headerTitle}</h1>
        <p style="color:rgba(255,255,255,0.8);margin:0;font-size:15px">Hola <strong>${name}</strong>, ya puedes empezar a usar ${cfg.displayName}</p>
      </div>

      <!-- Resumen compra -->
      <div style="padding:32px 40px 0">
        <div style="background:linear-gradient(135deg,#f0f9f8,#e6f4f3);border:1px solid #d0eeec;border-radius:16px;padding:24px;margin-bottom:24px">
          <div style="font-size:12px;font-weight:700;color:#2ab3aa;letter-spacing:1px;text-transform:uppercase;margin-bottom:16px">✅ Resumen de tu compra</div>
          <table style="width:100%;border-collapse:collapse">
            <tr>
              <td style="padding:8px 0;font-size:13px;color:#4a6572;width:160px">Plan contratado</td>
              <td style="font-size:15px;font-weight:800;color:#1a2533">${planName}</td>
            </tr>
            ${filasImporte}
            <tr style="border-top:1px solid #d0eeec">
              <td style="padding:8px 0;font-size:13px;color:#4a6572">Estado</td>
              <td><span style="background:#f0fdf4;color:#166534;border-radius:8px;padding:4px 12px;font-size:13px;font-weight:700">✓ Activa</span></td>
            </tr>
          </table>
        </div>

        ${billingBlock}

        <!-- Acceso -->
        <div style="background:#fff8f0;border:1px solid #fde68a;border-radius:16px;padding:24px;margin-bottom:24px">
          <div style="font-size:12px;font-weight:700;color:#d97706;letter-spacing:1px;text-transform:uppercase;margin-bottom:16px">🖥️ Tus datos de acceso a ${cfg.displayName}</div>
          <table style="width:100%;border-collapse:collapse">
            <tr>
              <td style="padding:8px 0;font-size:13px;color:#92400e;width:160px">URL</td>
              <td style="padding:8px 0"><a href="${cfg.loginUrl}" style="color:#1a6478;font-weight:700;font-size:14px">${cfg.loginUrl.replace('https://', '')}</a></td>
            </tr>
            <tr style="border-top:1px solid #fde68a">
              <td style="padding:8px 0;font-size:13px;color:#92400e">Email</td>
              <td style="padding:8px 0;font-size:14px;font-weight:700;color:#1a2533">${to}</td>
            </tr>
            <tr style="border-top:1px solid #fde68a">
              <td style="padding:8px 0;font-size:13px;color:#92400e">Contraseña</td>
              <td style="padding:8px 0;font-size:14px;color:#1a2533">La que elegiste al registrarte</td>
            </tr>
          </table>
        </div>

        ${cfg.extraBlockHtml(to)}

        <!-- CTA -->
        <a href="${cfg.loginUrl}" style="display:block;background:${cfg.accentGradient};color:white;text-align:center;padding:18px;border-radius:14px;text-decoration:none;font-weight:800;font-size:17px;margin-bottom:16px;letter-spacing:0.3px">
          Acceder a ${cfg.entityPossessive} →
        </a>
        <a href="https://innovapp.es/dashboard" style="display:block;text-align:center;color:#88a8b0;font-size:13px;text-decoration:none;margin-bottom:32px">
          Ver mi suscripción en innovapp.es →
        </a>
      </div>

      <!-- Pasos rápidos -->
      <div style="background:#f8fafb;border-top:1px solid #eef1f4;padding:28px 40px">
        <div style="font-size:13px;font-weight:700;color:#1a2533;margin-bottom:16px">🚀 Primeros pasos recomendados</div>
        ${cfg.steps.map((t, i) => `
          <div style="display:flex;align-items:center;gap:12px;padding:8px 0;font-size:14px;color:#4a6572">
            <div style="width:24px;height:24px;border-radius:50%;background:${cfg.accentGradient};color:white;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;flex-shrink:0">${i + 1}</div>
            ${t}
          </div>`).join('')}
      </div>

      <!-- Footer -->
      <div style="background:#1a2533;padding:24px 40px;text-align:center">
        <p style="color:rgba(255,255,255,0.4);font-size:12px;margin:0 0 8px">© 2025 innovapp · Todos los derechos reservados</p>
        <div style="display:flex;justify-content:center;gap:16px">
          ${[['Privacidad','https://innovapp.es/privacidad'],['Aviso Legal','https://innovapp.es/aviso-legal'],['Soporte',`mailto:${CONTACT_EMAIL}`]].map(([l,h]) => `<a href="${h}" style="color:rgba(255,255,255,0.3);font-size:12px;text-decoration:none">${l}</a>`).join('')}
        </div>
      </div>
    </div>`
  })
  if (error) throw new Error(`Resend: ${error.name} — ${error.message}`)
}

export async function sendRenewalReminder(to: string, name: string, daysLeft: number, productSlug: string = 'servix') {
  const cfg = CONFIG_BY_PRODUCT[productSlug] || DEFAULT_CONFIG
  const { error } = await resend.emails.send({
    from: FROM, to,
    subject: `⚠️ Tu suscripción ${cfg.displayName} vence en ${daysLeft} días`,
    html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:32px"><h2>Hola ${name},</h2><p>Tu suscripción a ${cfg.displayName} vence en <strong>${daysLeft} días</strong>.</p><a href="https://innovapp.es/dashboard" style="display:block;background:${cfg.accentGradient};color:white;text-align:center;padding:14px;border-radius:10px;text-decoration:none;font-weight:700">Renovar suscripción →</a></div>`
  })
  if (error) throw new Error(`Resend: ${error.name} — ${error.message}`)
}

export async function sendCancellationEmail(to: string, name: string, productSlug: string = 'servix') {
  const cfg = CONFIG_BY_PRODUCT[productSlug] || DEFAULT_CONFIG
  const { error } = await resend.emails.send({
    from: FROM, to,
    subject: `Tu suscripción ${cfg.displayName} ha sido cancelada`,
    html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:32px"><h2>Hola ${name},</h2><p>Tu suscripción a ${cfg.displayName} ha sido cancelada. Lamentamos verte partir.</p><p>Si cambias de opinión, puedes volver cuando quieras en <a href="https://innovapp.es">innovapp.es</a>.</p></div>`
  })
  if (error) throw new Error(`Resend: ${error.name} — ${error.message}`)
}

export interface ContactPayload {
  name: string
  email: string
  phone?: string
  product?: string
  message: string
}

const escapeHtml = (s: string) =>
  String(s ?? '').replace(/[&<>"]/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string
  ))

/** Envía a contacto@innovapp.es el mensaje del formulario de /contacto.
 *  reply_to = email del usuario, para poder responder directamente. */
export async function sendContactEmail(data: ContactPayload) {
  const tag = data.product?.trim() ? data.product.trim() : 'General'
  const row = (label: string, value?: string) =>
    value?.trim()
      ? `<tr><td style="padding:6px 0;font-size:13px;color:#88a8b0;width:150px;vertical-align:top">${label}</td><td style="font-size:14px;color:#1e1e1e;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`
      : ''

  const { error } = await resend.emails.send({
    from: FROM,
    to: CONTACT_EMAIL,
    replyTo: data.email,
    subject: `Nuevo contacto desde innovapp.es — ${tag}`,
    html: `
    <div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;padding:32px">
      <h2 style="font-size:18px;color:#1e1e1e;margin:0 0 4px">Nuevo mensaje desde el formulario de contacto</h2>
      <p style="font-size:13px;color:#88a8b0;margin:0 0 20px">innovapp.es/contacto — producto de interés: <strong>${escapeHtml(tag)}</strong></p>
      <table style="width:100%;border-collapse:collapse">
        ${row('Nombre', data.name)}
        ${row('Email', data.email)}
        ${row('Teléfono', data.phone)}
        ${row('Producto', data.product)}
        ${row('Mensaje', data.message)}
      </table>
    </div>`,
  })

  // El SDK de Resend no lanza en errores de API: hay que mirar el campo `error`.
  if (error) throw new Error(`Resend: ${error.name} — ${error.message}`)
}

export interface BajaPayload {
  name: string
  email: string
  phone?: string
  service: string
  account?: string
  reason?: string
}

/** Envía a contacto@innovapp.es una solicitud de baja de servicio del formulario de /baja.
 *  reply_to = email del solicitante, para confirmarle la baja respondiendo al correo. */
export async function sendBajaEmail(data: BajaPayload) {
  const row = (label: string, value?: string) =>
    value?.trim()
      ? `<tr><td style="padding:6px 0;font-size:13px;color:#88a8b0;width:170px;vertical-align:top">${label}</td><td style="font-size:14px;color:#1e1e1e;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`
      : ''

  const { error } = await resend.emails.send({
    from: FROM,
    to: CONTACT_EMAIL,
    replyTo: data.email,
    subject: `Solicitud de baja — ${data.service} — ${data.name}`,
    html: `
    <div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;padding:32px">
      <h2 style="font-size:18px;color:#1e1e1e;margin:0 0 4px">Solicitud de baja de servicio</h2>
      <p style="font-size:13px;color:#88a8b0;margin:0 0 20px">innovapp.es/baja — servicio: <strong>${escapeHtml(data.service)}</strong></p>
      <table style="width:100%;border-collapse:collapse">
        ${row('Nombre', data.name)}
        ${row('Email de la cuenta', data.email)}
        ${row('Teléfono', data.phone)}
        ${row('Servicio', data.service)}
        ${row('Negocio / cuenta', data.account)}
        ${row('Motivo', data.reason)}
      </table>
      <p style="font-size:12px;color:#88a8b0;margin:20px 0 0">Comprueba que quien lo pide es el titular de la cuenta antes de tramitarla. Responde a este correo para confirmarle la baja.</p>
    </div>`,
  })

  // El SDK de Resend no lanza en errores de API: hay que mirar el campo `error`.
  if (error) throw new Error(`Resend: ${error.name} — ${error.message}`)
}

// Remitente de los avisos de las landings de Agentes IA (dominio verificado en Resend).
const FROM_NOTIFICACIONES = 'Innovapp <notificaciones@mail.innovapp.es>'

export interface LeadEmail {
  /** Origen del lead: clave de FUENTES_LEAD (data/sectores.ts). */
  fuente: FuenteLead & { clave: string }
  nombre: string
  negocio: string
  telefono: string
  email: string
  localidad: string
  mensaje?: string
  consentimiento: { fecha: string; ip: string; texto: string }
}

/** Aviso a contacto@innovapp.es de un lead de una landing de Agentes IA (restaurantes o sector),
 *  con la prueba del consentimiento (fecha, IP y texto aceptado). reply_to = email del lead. */
export async function sendLeadEmail(data: LeadEmail) {
  const row = (label: string, value?: string) =>
    value?.trim()
      ? `<tr><td style="padding:6px 0;font-size:13px;color:#6e6862;width:150px;vertical-align:top">${label}</td><td style="font-size:14px;color:#1e1e1e;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`
      : ''
  const fecha = new Date(data.consentimiento.fecha).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })

  const { error } = await resend.emails.send({
    from: FROM_NOTIFICACIONES,
    to: CONTACT_EMAIL,
    replyTo: data.email,
    subject: `Nuevo lead ${data.fuente.clave} — ${data.negocio} (${data.localidad})`,
    html: `
    <div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;padding:32px">
      <h2 style="font-size:18px;color:#1e1e1e;margin:0 0 4px">Quieren que les llaméis</h2>
      <p style="font-size:13px;color:#6e6862;margin:0 0 20px">innovapp.es${escapeHtml(data.fuente.ruta)}</p>
      <table style="width:100%;border-collapse:collapse">
        ${row('Nombre', data.nombre)}
        ${row(data.fuente.etiquetaNegocio, data.negocio)}
        ${row('Teléfono', data.telefono)}
        ${row('Email', data.email)}
        ${row('Localidad', data.localidad)}
        ${row('Mensaje', data.mensaje)}
      </table>
      <p style="font-size:12px;color:#6e6862;line-height:1.6;margin:20px 0 0">
        Consentimiento: ${escapeHtml(fecha)} (Europe/Madrid) desde la IP ${escapeHtml(data.consentimiento.ip)}.<br>
        Texto aceptado: «${escapeHtml(data.consentimiento.texto)}»
      </p>
    </div>`,
  })

  // El SDK de Resend no lanza en errores de API: hay que mirar el campo `error`.
  if (error) throw new Error(`Resend: ${error.name} — ${error.message}`)
}

/** Respuesta automática al lead, con el texto de su sector. reply_to = contacto@innovapp.es. */
export async function sendLeadAutorespuesta(to: string, nombre: string, fuente: FuenteLead) {
  const { error } = await resend.emails.send({
    from: FROM_NOTIFICACIONES,
    to,
    replyTo: CONTACT_EMAIL,
    subject: 'Hemos recibido tu solicitud — Innovapp',
    html: `
    <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:32px;color:#1e1e1e">
      <h2 style="font-size:20px;margin:0 0 16px">Hola, ${escapeHtml(nombre)}:</h2>
      <p style="font-size:15px;line-height:1.7;margin:0 0 14px">Gracias por tu interés en ${escapeHtml(fuente.servicio)}. Te llamaremos en cuanto podamos para concertar una visita de 15 minutos y ver qué necesita tu ${escapeHtml(fuente.etiquetaNegocio.toLowerCase())}.</p>
      ${fuente.numeroDemo
        ? `<p style="font-size:15px;line-height:1.7;margin:0 0 14px">Si quieres hablar antes con nosotros, <a href="${waLink(`Hola, quiero información sobre ${fuente.servicio}`)}" style="color:#8a5a12;font-weight:600">escríbenos por WhatsApp</a>.</p>
      <p style="font-size:15px;line-height:1.7;margin:0 0 14px">Mientras tanto, <a href="${waLink(fuente.mensajeDemo, fuente.numeroDemo)}" style="color:#8a5a12;font-weight:600">prueba la demo</a>: escríbele como lo haría un cliente.</p>`
        : `<p style="font-size:15px;line-height:1.7;margin:0 0 14px">Mientras tanto, si quieres, puedes <a href="${waLink(fuente.mensajeDemo)}" style="color:#8a5a12;font-weight:600">hablar por WhatsApp con nuestro agente IA</a> y ver la demo.</p>`}
      <p style="font-size:15px;line-height:1.7;margin:0 0 24px">Si quieres añadir algo, responde a este correo.</p>
      <p style="font-size:15px;margin:0">El equipo de Innovapp</p>
      <p style="font-size:12px;color:#6e6862;line-height:1.6;margin:28px 0 0">Recibes este correo porque has rellenado el formulario de innovapp.es${escapeHtml(fuente.ruta)}. Si no has sido tú, ignóralo o escríbenos a ${CONTACT_EMAIL}.</p>
    </div>`,
  })

  if (error) throw new Error(`Resend: ${error.name} — ${error.message}`)
}

export async function sendNewsletterConfirmation(to: string) {
  const { error } = await resend.emails.send({
    from: FROM, to,
    subject: '✅ Suscripción a la newsletter de innovapp confirmada',
    html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:32px"><h2>¡Gracias por suscribirte!</h2><p>Te mantendremos informado sobre novedades de Servix, GymStack y el sector.</p></div>`
  })
  if (error) throw new Error(`Resend: ${error.name} — ${error.message}`)
}

export interface FacturaEmail {
  to: string
  bcc?: string | null
  replyTo?: string | null
  asunto: string
  html: string
  adjunto: { nombre: string; datos: Buffer }
}

/** Envía una factura en PDF. Devuelve el id de Resend (para el log de facturación). */
export async function sendFacturaEmail(m: FacturaEmail): Promise<string | null> {
  const { data, error } = await resend.emails.send({
    from: FROM,
    to: m.to,
    ...(m.bcc ? { bcc: m.bcc } : {}),
    ...(m.replyTo ? { replyTo: m.replyTo } : {}),
    subject: m.asunto,
    html: m.html,
    attachments: [{ filename: m.adjunto.nombre, content: m.adjunto.datos }],
  })
  // El SDK de Resend no lanza en errores de API: hay que mirar el campo `error`.
  if (error) throw new Error(`Resend: ${error.name} — ${error.message}`)
  return data?.id ?? null
}

/** Enlace para restablecer la contraseña (caduca en 1 hora). */
export async function sendPasswordResetEmail(to: string, name: string, url: string) {
  const { data, error } = await resend.emails.send({
    from: FROM, to,
    subject: 'Restablece tu contraseña de innovapp',
    html: `
    <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px;color:#1e1e1e">
      <div style="font-size:24px;font-weight:800;margin-bottom:24px">innov<span style="color:#ee7528">app</span></div>
      <p style="font-size:15px">Hola${name ? ` ${name}` : ''},</p>
      <p style="font-size:15px;line-height:1.6">Hemos recibido una solicitud para restablecer tu contraseña. Pulsa el botón para crear una nueva. El enlace caduca en 1 hora y solo se puede usar una vez.</p>
      <p style="margin:28px 0"><a href="${url}" style="background:#ee7528;color:#1e1e1e;padding:14px 24px;border-radius:12px;text-decoration:none;font-weight:700;display:inline-block">Restablecer contraseña</a></p>
      <p style="font-size:13px;color:#5f6b7a;line-height:1.6">Si el botón no funciona, copia este enlace en el navegador:<br>${url}</p>
      <p style="font-size:13px;color:#5f6b7a">Si no lo has pedido tú, ignora este correo: tu contraseña no cambiará.</p>
    </div>`,
  })
  // El SDK de Resend no lanza en errores de API: hay que mirar `error`
  if (error) throw new Error(`Resend: ${error.message}`)
  return data?.id
}

// --- Promoción «4 webs gratis + IA» (/webgratis) ---
export interface PromoEmail {
  email: string
  name: string
  businessName: string
  confirmToken: string
  marketingConsent: boolean
}

const URL_SITIO = 'https://innovapp.es'

function piePromo(e: PromoEmail): string {
  const baja = e.marketingConsent
    ? `<br>Si ya no quieres recibir novedades y ofertas de Innovapp, <a href="${URL_SITIO}/api/promo/unsubscribe?token=${encodeURIComponent(e.confirmToken)}" style="color:#6e6862">date de baja aquí</a>.`
    : ''
  return `<p style="font-size:12px;color:#6e6862;line-height:1.6;margin:28px 0 0;border-top:1px solid #ebe8e5;padding-top:16px">
    Responsable: ${escapeHtml(LEGAL_OWNER)} (${escapeHtml(LEGAL_TRADE_NAME)}). Finalidad: gestionar tu inscripción en la promoción${e.marketingConsent ? ' y enviarte comunicaciones comerciales, que aceptaste' : ''}. Derechos: acceso, rectificación, supresión y otros en ${CONTACT_EMAIL}. <a href="${URL_SITIO}/privacidad" style="color:#6e6862">Política de privacidad</a> · <a href="${URL_SITIO}/webgratis#bases" style="color:#6e6862">Bases de la promoción</a>.${baja}
    <br>Esta promoción no está patrocinada, avalada ni administrada por Instagram, Facebook ni Meta, ni asociada a ellas.</p>`
}

const botonPromo = (href: string, texto: string) =>
  `<p style="margin:24px 0"><a href="${href}" style="display:inline-block;background:#ee7528;color:#1e1e1e;font-weight:700;text-decoration:none;padding:14px 26px;border-radius:12px">${texto}</a></p>`

/** Doble opt-in: el participante confirma su inscripción desde este email. */
export async function sendPromoConfirmacion(e: PromoEmail) {
  const enlace = `${URL_SITIO}/api/promo/confirm?token=${encodeURIComponent(e.confirmToken)}`
  const { error } = await resend.emails.send({
    from: REMITENTE_PROMO,
    to: e.email,
    replyTo: CONTACT_EMAIL,
    subject: `Confirma tu inscripción en «${MAX_WEBS} webs gratis + IA»`,
    html: `
    <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:32px;color:#1e1e1e">
      <h2 style="font-size:20px;margin:0 0 16px">Hola, ${escapeHtml(e.name)}:</h2>
      <p style="font-size:15px;line-height:1.7;margin:0 0 8px">Hemos recibido la inscripción de <strong>${escapeHtml(e.businessName)}</strong> en la promoción «${MAX_WEBS} webs gratis + IA». Para que cuente, confírmala con este botón:</p>
      ${botonPromo(enlace, 'Confirmar mi inscripción')}
      <p style="font-size:15px;line-height:1.7;margin:0 0 6px"><strong>Recuerda los requisitos:</strong></p>
      <ul style="font-size:15px;line-height:1.7;margin:0 0 14px;padding-left:20px">
        <li>Seguir a <a href="${INSTAGRAM_URL}" style="color:#9a4a14">@${INSTAGRAM_HANDLE}</a> en Instagram durante toda la promoción.</li>
        <li>Una inscripción por negocio, presentada por el titular o representante legal, mayor de edad.</li>
        <li>Inscripción antes del 15 de diciembre de 2026 a las 12:00 (hora peninsular).</li>
      </ul>
      <p style="font-size:15px;line-height:1.7;margin:0 0 14px">El <strong>15 de diciembre de 2026</strong> elegiremos ${MAX_WEBS} negocios entre todos los participantes y les avisaremos por email.</p>
      <p style="font-size:15px;line-height:1.7;margin:0">Puedes leer las bases completas en <a href="${URL_SITIO}/webgratis#bases" style="color:#9a4a14">innovapp.es/webgratis</a>.</p>
      <p style="font-size:13px;color:#6e6862;line-height:1.6;margin:18px 0 0">Si no te has inscrito tú, ignora este email: sin confirmar, la inscripción no cuenta.</p>
      ${piePromo(e)}
    </div>`,
  })
  if (error) throw new Error(`Resend: ${error.name} — ${error.message}`)
}

/** Tras confirmar: «Ya estás dentro». */
export async function sendPromoDentro(e: PromoEmail) {
  const { error } = await resend.emails.send({
    from: REMITENTE_PROMO,
    to: e.email,
    replyTo: CONTACT_EMAIL,
    subject: `Ya estás dentro de «${MAX_WEBS} webs gratis + IA»`,
    html: `
    <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:32px;color:#1e1e1e">
      <h2 style="font-size:20px;margin:0 0 16px">¡Ya estás dentro, ${escapeHtml(e.name)}!</h2>
      <p style="font-size:15px;line-height:1.7;margin:0 0 14px">La inscripción de <strong>${escapeHtml(e.businessName)}</strong> está confirmada. El 15 de diciembre de 2026 elegiremos ${MAX_WEBS} negocios y les avisaremos por email.</p>
      <p style="font-size:15px;line-height:1.7;margin:0">Recuerda seguir a <strong>@${INSTAGRAM_HANDLE}</strong> en Instagram durante toda la promoción: es uno de los requisitos y lo comprobamos antes de elegir.</p>
      ${botonPromo(INSTAGRAM_URL, `Seguir a @${INSTAGRAM_HANDLE}`)}
      ${piePromo(e)}
    </div>`,
  })
  if (error) throw new Error(`Resend: ${error.name} — ${error.message}`)
}

/** Aviso a un ganador (se envía a mano desde /admin/captacion). Acepta respondiendo al email. */
export async function sendPromoSeleccionado(e: PromoEmail) {
  const { error } = await resend.emails.send({
    from: REMITENTE_PROMO,
    to: e.email,
    replyTo: CONTACT_EMAIL,
    subject: `¡${e.businessName} ha sido seleccionado en «${MAX_WEBS} webs gratis + IA»!`,
    html: `
    <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:32px;color:#1e1e1e">
      <h2 style="font-size:20px;margin:0 0 16px">¡Enhorabuena, ${escapeHtml(e.name)}!</h2>
      <p style="font-size:15px;line-height:1.7;margin:0 0 14px"><strong>${escapeHtml(e.businessName)}</strong> es uno de los ${MAX_WEBS} negocios seleccionados en la promoción «${MAX_WEBS} webs gratis + IA».</p>
      <p style="font-size:15px;line-height:1.7;margin:0 0 6px"><strong>Plazos:</strong></p>
      <ol style="font-size:15px;line-height:1.7;margin:0 0 14px;padding-left:20px">
        <li><strong>${DIAS_ACEPTAR} días naturales</strong> desde este aviso para aceptar la selección y las condiciones: basta con <strong>responder a este email</strong> diciendo que aceptas.</li>
        <li><strong>${DIAS_MATERIAL} días naturales</strong> desde tu aceptación para enviarnos el dominio y la información de tu negocio.</li>
      </ol>
      <p style="font-size:15px;line-height:1.7;margin:0 0 6px"><strong>Lo que necesitamos:</strong></p>
      <ul style="font-size:15px;line-height:1.7;margin:0 0 14px;padding-left:20px">
        <li>El dominio, registrado a tu nombre, o los datos de acceso para que gestionemos el alta.</li>
        <li>Tu logo.</li>
        <li>Los textos de la web (presentación, servicios, horario, ubicación…).</li>
        <li>Fotos de tu negocio, tus productos o tus trabajos.</li>
        <li>La lista de servicios o productos con sus precios.</li>
      </ul>
      <p style="font-size:15px;line-height:1.7;margin:0 0 14px">Recuerda las condiciones: el diseño y desarrollo de la web son gratis; el dominio y el alojamiento y mantenimiento con Innovapp (${CUOTA_MANTENIMIENTO} €/mes + IVA, permanencia mínima de ${PERMANENCIA_MESES} meses) corren de tu cuenta. Tienes todos los detalles en las <a href="${URL_SITIO}/webgratis#bases" style="color:#9a4a14">bases de la promoción</a>.</p>
      <p style="font-size:15px;line-height:1.7;margin:0">Si no aceptas o no cumples los plazos, la plaza pasará a un suplente.</p>
      ${piePromo(e)}
    </div>`,
  })
  if (error) throw new Error(`Resend: ${error.name} — ${error.message}`)
}

/** Aviso a un suplente (se envía a mano desde /admin/captacion). */
export async function sendPromoSuplente(e: PromoEmail, orden: number) {
  const { error } = await resend.emails.send({
    from: REMITENTE_PROMO,
    to: e.email,
    replyTo: CONTACT_EMAIL,
    subject: `Eres suplente nº ${orden} en «${MAX_WEBS} webs gratis + IA»`,
    html: `
    <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:32px;color:#1e1e1e">
      <h2 style="font-size:20px;margin:0 0 16px">Hola, ${escapeHtml(e.name)}:</h2>
      <p style="font-size:15px;line-height:1.7;margin:0 0 14px"><strong>${escapeHtml(e.businessName)}</strong> ha quedado como <strong>suplente nº ${orden}</strong> en la promoción «${MAX_WEBS} webs gratis + IA».</p>
      <p style="font-size:15px;line-height:1.7;margin:0 0 14px">Si alguno de los ganadores renuncia, no responde o no cumple los plazos, su plaza pasa al primer suplente disponible, por orden. Si te llega el turno, te avisaremos por email y tendrás ${DIAS_ACEPTAR} días para aceptar y ${DIAS_MATERIAL} para enviarnos el dominio y la información de tu negocio.</p>
      <p style="font-size:15px;line-height:1.7;margin:0">Gracias por participar. Puedes consultar las <a href="${URL_SITIO}/webgratis#bases" style="color:#9a4a14">bases de la promoción</a>.</p>
      ${piePromo(e)}
    </div>`,
  })
  if (error) throw new Error(`Resend: ${error.name} — ${error.message}`)
}

/** Contraseña nueva del panel de GymStack, restablecida por un administrador de innovapp. */
export async function sendGymstackPasswordReset(to: string, name: string | null, gymName: string, password: string) {
  const cfg = CONFIG_BY_PRODUCT.gymstack
  const { error } = await resend.emails.send({
    from: FROM, to,
    replyTo: CONTACT_EMAIL,
    subject: `Nueva contraseña de GymStack — ${gymName}`,
    html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:32px;color:#1e1e1e">
      <h2 style="margin:0 0 16px">Hola${name ? `, ${escapeHtml(name)}` : ''}:</h2>
      <p>Hemos restablecido la contraseña de tu acceso al panel de <strong>${escapeHtml(gymName)}</strong> en GymStack. La anterior ya no sirve.</p>
      <table style="margin:20px 0;border-collapse:collapse">
        <tr><td style="padding:6px 16px 6px 0;color:#6e6862">Usuario</td><td style="font-family:monospace">${escapeHtml(to)}</td></tr>
        <tr><td style="padding:6px 16px 6px 0;color:#6e6862">Contraseña</td><td style="font-family:monospace;font-weight:700">${escapeHtml(password)}</td></tr>
      </table>
      <a href="${cfg.loginUrl}" style="display:block;background:${cfg.accentGradient};color:white;text-align:center;padding:14px;border-radius:10px;text-decoration:none;font-weight:700">Entrar al panel →</a>
      <p style="font-size:13px;color:#6e6862;margin-top:20px">Te recomendamos cambiarla en Configuración › Mi cuenta después de entrar. Si no has pedido este cambio, escríbenos a ${escapeHtml(CONTACT_EMAIL)}.</p>
    </div>`,
  })
  if (error) throw new Error(`Resend: ${error.name} — ${error.message}`)
}

// --- Pago por transferencia bancaria ---
export interface TransferenciaEmail {
  to: string
  name: string
  producto: string
  importe: number
  referencia: string
  url: string
  datos: { titular: string; iban: string; bic: string; banco: string; instrucciones: string; diasPlazo: number }
}

/** Datos bancarios y concepto para completar un alta pagada por transferencia. */
export async function sendTransferenciaEmail(m: TransferenciaEmail) {
  const fila = (k: string, v: string) => v
    ? `<tr><td style="padding:8px 0;color:#5f6b7a;font-size:13px">${k}</td><td style="padding:8px 0;font-weight:700;font-size:14px;text-align:right">${escapeHtml(v)}</td></tr>`
    : ''
  const d = splitVatIncluded(m.importe)
  const { data, error } = await resend.emails.send({
    from: FROM, to: m.to,
    subject: `Datos para tu transferencia · ${m.producto}`,
    html: `
    <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px;color:#1e1e1e">
      <div style="font-size:24px;font-weight:800;margin-bottom:24px">innov<span style="color:#ee7528">app</span></div>
      <p style="font-size:15px">Hola ${escapeHtml(m.name)},</p>
      <p style="font-size:15px;line-height:1.6">Hemos registrado tu alta en <b>${escapeHtml(m.producto)}</b>. Para completarla, haz una transferencia con estos datos en un plazo de ${m.datos.diasPlazo} días:</p>
      <table style="width:100%;border-collapse:collapse;background:#fdf0e8;border-radius:12px;padding:8px 16px;margin:20px 0">
        ${fila('Base imponible', formatEUR(d.base))}${fila(`IVA (${VAT_RATE} %)`, formatEUR(d.vat))}${fila('Importe a transferir', formatEUR(d.total))}${fila('Titular', m.datos.titular)}${fila('IBAN', m.datos.iban)}${fila('BIC', m.datos.bic)}${fila('Banco', m.datos.banco)}${fila('Concepto', m.referencia)}
      </table>
      <p style="font-size:14px;line-height:1.6"><b>Indica el concepto ${escapeHtml(m.referencia)}</b> para que podamos identificar tu pago. Activaremos tu cuenta en cuanto lo recibamos y te avisaremos por email.</p>
      ${m.datos.instrucciones ? `<p style="font-size:14px;line-height:1.6">${escapeHtml(m.datos.instrucciones)}</p>` : ''}
      <p style="margin:24px 0"><a href="${m.url}" style="background:#ee7528;color:#1e1e1e;padding:14px 24px;border-radius:12px;text-decoration:none;font-weight:700;display:inline-block">Ver datos de pago</a></p>
      <p style="font-size:13px;color:#5f6b7a">¿Dudas? Escríbenos a ${CONTACT_EMAIL}.</p>
    </div>`,
  })
  // El SDK de Resend no lanza en errores de API: hay que mirar `error`
  if (error) throw new Error(`Resend: ${error.message}`)
  return data?.id
}

/** Solucionario de «101 acertijos» (/acertijos-s1): enlace personal de descarga del PDF. */
export async function sendSolucionario(r: { email: string; nombre: string; token: string }) {
  const enlace = `${URL_SITIO}/api/captacion/solucionario?t=${r.token}`
  const { error } = await resend.emails.send({
    from: FROM_NOTIFICACIONES,
    to: r.email,
    replyTo: CONTACT_EMAIL,
    subject: 'Aquí tienes las soluciones de «101 acertijos»',
    html: `
    <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:32px;color:#14203f">
      <h2 style="font-size:20px;margin:0 0 16px">Hola, ${escapeHtml(r.nombre)}:</h2>
      <p style="font-size:15px;line-height:1.7;margin:0">Este es el solucionario de «101 acertijos» (Serie 1, primera edición), en PDF y con la misma numeración que el libro.</p>
      <p style="margin:24px 0"><a href="${enlace}" style="display:inline-block;background:#ffd447;color:#14203f;font-weight:700;text-decoration:none;padding:14px 26px;border-radius:12px">Descargar las soluciones</a></p>
      <p style="font-size:15px;line-height:1.7;margin:0">Guarda este correo: puedes volver a descargarlo cuando quieras. Si alguna respuesta no te cuadra, contesta a este mensaje y lo miramos.</p>
      <p style="font-size:12px;color:#5c6478;line-height:1.6;margin:28px 0 0;border-top:1px solid #e3e6ee;padding-top:16px">
        Recibes este correo porque pediste el solucionario en innovapp.es/acertijos-s1. Si no fuiste tú, ignóralo.
        Responsable: ${escapeHtml(LEGAL_OWNER)} (${escapeHtml(LEGAL_TRADE_NAME)}). Derechos: acceso, rectificación, supresión y otros en ${CONTACT_EMAIL}. <a href="${URL_SITIO}/privacidad" style="color:#5c6478">Política de privacidad</a>.</p>
    </div>`,
    text: `Hola, ${r.nombre}:\n\nEste es el solucionario de «101 acertijos» (Serie 1, primera edición), en PDF y con la misma numeración que el libro.\n\nDescargar las soluciones: ${enlace}\n\nGuarda este correo: puedes volver a descargarlo cuando quieras. Si alguna respuesta no te cuadra, contesta a este mensaje y lo miramos.\n\nRecibes este correo porque pediste el solucionario en innovapp.es/acertijos-s1. Si no fuiste tú, ignóralo.\nResponsable: ${LEGAL_OWNER} (${LEGAL_TRADE_NAME}). Privacidad: ${URL_SITIO}/privacidad\n`,
  })
  if (error) throw new Error(`Resend: ${error.name} — ${error.message}`)
}

/** PDF de cualquier otra campaña de captación: mismo enlace personal, con el nombre de la campaña. */
export async function sendPdfCampana(r: { email: string; nombre: string | null; token: string }, campana: string) {
  const enlace = `${URL_SITIO}/api/captacion/solucionario?t=${r.token}`
  const saludo = r.nombre ? `Hola, ${r.nombre}:` : 'Hola:'
  const { error } = await resend.emails.send({
    from: FROM_NOTIFICACIONES,
    to: r.email,
    replyTo: CONTACT_EMAIL,
    subject: `Tu descarga: ${campana}`,
    html: `
    <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:32px;color:#1e1e1e">
      <h2 style="font-size:20px;margin:0 0 16px">${escapeHtml(saludo)}</h2>
      <p style="font-size:15px;line-height:1.7;margin:0">Aquí tienes el PDF de «${escapeHtml(campana)}» que nos pediste.</p>
      ${botonPromo(enlace, 'Descargar el PDF')}
      <p style="font-size:12px;color:#6e6862;line-height:1.6;margin:28px 0 0;border-top:1px solid #ebe8e5;padding-top:16px">
        Si no lo pediste tú, ignora este correo. Responsable: ${escapeHtml(LEGAL_OWNER)} (${escapeHtml(LEGAL_TRADE_NAME)}). Derechos: acceso, rectificación, supresión y otros en ${CONTACT_EMAIL}. <a href="${URL_SITIO}/privacidad" style="color:#6e6862">Política de privacidad</a>.</p>
    </div>`,
    text: `${saludo}\n\nAquí tienes el PDF de «${campana}» que nos pediste: ${enlace}\n\nSi no lo pediste tú, ignora este correo.\nResponsable: ${LEGAL_OWNER} (${LEGAL_TRADE_NAME}). Privacidad: ${URL_SITIO}/privacidad\n`,
  })
  if (error) throw new Error(`Resend: ${error.name} — ${error.message}`)
}
