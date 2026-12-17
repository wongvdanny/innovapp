import { randomBytes } from 'crypto'
import type { captacion_campanas, captacion_registros } from '@prisma/client'
import { prisma } from '../prisma'
import { sendPdfCampana, sendSolucionario } from '../email'
import { altaPublica } from '../newsletter/suscriptores'
import { ACERTIJOS } from './config'
import { pdfDeCampana } from './archivos'

// Alta de un registro en cualquier campaña. La usan /api/captacion/registro y los formularios
// propios (p. ej. /api/captacion/acertijos).

export interface NuevoRegistro {
  medio: string
  nombre: string | null
  email: string | null
  telefono: string | null
  datos: Record<string, string>
  /** Texto exacto que aceptó la persona. */
  consentimiento: string
  /** Texto de la casilla de novedades, si la marcó. */
  novedades: string | null
  sector?: string
  ip: string | null
  userAgent: string | null
}

const ESPERA_REENVIO_MS = 2 * 60 * 1000

/** Email con el enlace personal al PDF de la campaña. */
export async function enviarPdf(r: captacion_registros, c: captacion_campanas) {
  if (!r.email) throw new Error('el registro no tiene email')
  if (!(await pdfDeCampana(c.slug))) throw new Error('falta subir el PDF en /admin/captacion')
  if (c.slug === ACERTIJOS) await sendSolucionario({ email: r.email, nombre: r.nombre ?? '', token: r.token })
  else await sendPdfCampana({ email: r.email, nombre: r.nombre, token: r.token }, c.nombre)
  await prisma.captacion_registros.update({ where: { id: r.id }, data: { enviado_at: new Date() } })
}

/**
 * Guarda el registro y, si la campaña entrega un PDF, lo envía. Con un email ya registrado en la
 * campaña no se duplica ni se sobrescribe nada: solo se completan los datos que faltaban y se
 * reenvía el PDF (como mucho cada 2 min). `enviado: false` = guardado, pero el email ha fallado.
 */
export async function registrar(c: captacion_campanas, n: NuevoRegistro): Promise<{ enviado: boolean }> {
  const consentimiento_texto = [n.consentimiento, ...(n.novedades ? [n.novedades] : [])].join('\n')
  const previo = n.email ? await prisma.captacion_registros.findUnique({ where: { campana_email: { campana: c.slug, email: n.email } } }) : null
  const r = previo
    ? await prisma.captacion_registros.update({
      where: { id: previo.id },
      data: {
        nombre: previo.nombre ?? n.nombre, telefono: previo.telefono ?? n.telefono,
        datos: { ...n.datos, ...(previo.datos as Record<string, string>) },
        ...(n.novedades ? { novedades: true, consentimiento_texto } : {}),
      },
    })
    : await prisma.captacion_registros.create({
      data: {
        campana: c.slug, medio: n.medio, nombre: n.nombre, email: n.email, telefono: n.telefono, datos: n.datos, novedades: !!n.novedades,
        consentimiento_texto, ip: n.ip, user_agent: n.userAgent, token: randomBytes(32).toString('hex'),
      },
    })

  let enviado = true
  if (c.entrega_pdf && r.email && !(r.enviado_at && Date.now() - r.enviado_at.getTime() < ESPERA_REENVIO_MS)) {
    try { await enviarPdf(r, c) } catch (e) {
      console.error(`[captacion] ${c.slug}: fallo al enviar el PDF:`, e)
      enviado = false
    }
  }
  // Doble opt-in de la newsletter. Si falla, el registro ya está guardado: no se muestra error.
  if (n.novedades && n.email && enviado) {
    try {
      await altaPublica({ email: n.email, nombre: n.nombre, sector: n.sector }, n.ip, { texto: n.novedades, via: c.slug })
    } catch (e) { console.error(`[captacion] ${c.slug}: fallo en el alta de novedades:`, e) }
  }
  return { enviado }
}
