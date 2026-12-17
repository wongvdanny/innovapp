import { adminApi, texto } from '../../../../lib/facturacion/api'
import { FacturacionError } from '../../../../lib/facturacion/errores'
import { prisma } from '../../../../lib/prisma'
import { sendSolucionario } from '../../../../lib/email'
import { CAMPANAS, WEBGRATIS, nombreCampana } from '../../../../lib/captacion/config'
import { pdfDeCampana } from '../../../../lib/captacion/archivos'
import { aCsv } from '../../../../lib/captacion/csv'

// Admin de captación:
//   GET                     registros de todas las campañas + PDF de cada una
//   GET ?csv=1[&campana=]   CSV
//   PUT { id, notas }       notas internas
//   POST { id }             reenvía el email con el PDF
//   DELETE ?id=             borra el registro (derecho de supresión)
// Las inscripciones de /webgratis (PromoEntry) salen aquí solo para consulta: se gestionan en su pestaña.

async function listar(campana?: string) {
  const [propios, promo] = await Promise.all([
    prisma.captacion_registros.findMany({ where: campana ? { campana } : {}, orderBy: { created_at: 'desc' } }),
    !campana || campana === WEBGRATIS ? prisma.promoEntry.findMany({ where: { promo: WEBGRATIS } }) : [],
  ])
  const boletin = new Map((await prisma.newsletter_suscriptores.findMany({
    where: { email: { in: [...propios, ...promo].map(r => r.email) } }, select: { email: true, estado: true },
  })).map(s => [s.email, s.estado]))
  return [
    ...propios.map(({ token, user_agent, ...r }) => ({ ...r, created_at: r.created_at.toISOString(), boletin: boletin.get(r.email) ?? null, editable: true })),
    ...promo.map(p => ({
      id: p.id, campana: p.promo, medio: 'directo', nombre: p.name, email: p.email, novedades: p.marketingConsent,
      datos: { Negocio: p.businessName, Sector: p.sector, Localidad: `${p.city} (${p.province})`, Teléfono: p.phone, Instagram: `@${p.instagram}` },
      consentimiento_texto: p.consentText, ip: p.ip, enviado_at: null, descargas: 0, descargado_at: null, notas: p.adminNotes,
      created_at: p.createdAt.toISOString(), boletin: boletin.get(p.email) ?? null, editable: false,
    })),
  ].sort((a, b) => b.created_at.localeCompare(a.created_at))
}

const buscar = async (id: unknown) => {
  const r = texto(id) ? await prisma.captacion_registros.findUnique({ where: { id: texto(id) } }) : null
  if (!r) throw new FacturacionError('DATOS_INVALIDOS', 'Registro no encontrado')
  return r
}

export default adminApi({
  GET: async (req, res) => {
    const registros = await listar(texto(req.query.campana) || undefined)
    if (req.query.csv) {
      const filas = registros.map(r => [r.created_at, nombreCampana(r.campana), r.medio, r.nombre, r.email,
        Object.entries((r.datos ?? {}) as Record<string, unknown>).map(([k, v]) => `${CAMPANAS[r.campana]?.campos?.[k] ?? k}: ${v}`).join(' | '),
        r.novedades ? 'sí' : 'no', r.boletin ?? '', r.enviado_at, r.descargas, r.notas, r.consentimiento_texto, r.ip])
      res.setHeader('Content-Type', 'text/csv; charset=utf-8')
      res.setHeader('Content-Disposition', `attachment; filename="captacion-${new Date().toISOString().slice(0, 10)}.csv"`)
      return res.status(200).send(aCsv([['fecha', 'campaña', 'medio', 'nombre', 'email', 'datos', 'marcó novedades', 'estado newsletter', 'último envío', 'descargas', 'notas', 'consentimiento', 'ip'], ...filas]))
    }
    const archivos = await Promise.all(Object.entries(CAMPANAS).filter(([, c]) => c.pdf).map(async ([campana]) => {
      const a = await pdfDeCampana(campana)
      return { campana, archivo: a && { nombre: a.nombre, bytes: a.bytes, subido_at: a.subido_at } }
    }))
    return { registros, archivos }
  },
  PUT: async req => {
    const r = await buscar(req.body?.id)
    await prisma.captacion_registros.update({ where: { id: r.id }, data: { notas: texto(req.body?.notas).slice(0, 5000) || null } })
  },
  POST: async req => {
    const r = await buscar(req.body?.id)
    if (!(await pdfDeCampana(r.campana))) throw new FacturacionError('DATOS_INVALIDOS', 'Sube primero el PDF de la campaña')
    try { await sendSolucionario(r) } catch (e: any) { throw new FacturacionError('DATOS_INVALIDOS', `No se ha podido enviar: ${e.message}`) }
    await prisma.captacion_registros.update({ where: { id: r.id }, data: { enviado_at: new Date() } })
  },
  DELETE: async req => {
    const r = await buscar(req.query.id)
    await prisma.captacion_registros.delete({ where: { id: r.id } })
  },
})
