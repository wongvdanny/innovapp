import { randomBytes } from 'crypto'
import { adminApi, texto } from '../../../../lib/facturacion/api'
import { FacturacionError } from '../../../../lib/facturacion/errores'
import { prisma } from '../../../../lib/prisma'
import { ACERTIJOS, WEBGRATIS, aSlug } from '../../../../lib/captacion/config'

// Campañas de captación:
//   GET                                                lista con nº de registros
//   POST { nombre, slug?, tipo, entrega_pdf }          crear
//   PUT { slug, nombre, tipo, activa, entrega_pdf, nuevaClave? }
//   DELETE ?slug=                                      solo si no tiene registros
const err = (m: string) => new FacturacionError('DATOS_INVALIDOS', m)
const nuevaClave = () => randomBytes(32).toString('hex')
const campos = (b: any) => {
  const nombre = texto(b?.nombre).slice(0, 120)
  if (!nombre) throw err('Ponle un nombre a la campaña')
  return { nombre, tipo: texto(b?.tipo).slice(0, 60), entrega_pdf: b?.entrega_pdf === true }
}

export default adminApi({
  GET: async () => {
    const l = await prisma.captacion_campanas.findMany({ orderBy: { created_at: 'desc' }, include: { _count: { select: { captacion_registros: true } } } })
    return l.map(({ _count, ...c }) => ({ ...c, registros: _count.captacion_registros }))
  },
  POST: async req => {
    const datos = campos(req.body)
    const slug = aSlug(texto(req.body?.slug) || datos.nombre)
    if (!slug) throw err('El identificador necesita alguna letra o número')
    if (await prisma.captacion_campanas.findUnique({ where: { slug } })) throw err(`Ya existe una campaña con el identificador «${slug}»`)
    return prisma.captacion_campanas.create({ data: { ...datos, slug, clave: nuevaClave() } })
  },
  PUT: async req => prisma.captacion_campanas.update({
    where: { slug: texto(req.body?.slug) },
    data: { ...campos(req.body), activa: req.body?.activa === true, ...(req.body?.nuevaClave === true ? { clave: nuevaClave() } : {}) },
  }),
  DELETE: async req => {
    const slug = texto(req.query.slug)
    if (slug === ACERTIJOS || slug === WEBGRATIS) throw err('Esta campaña tiene su propia página en la web: puedes cerrarla, pero no borrarla')
    if (await prisma.captacion_registros.count({ where: { campana: slug } })) throw err('Tiene registros: ciérrala en lugar de borrarla')
    if (await prisma.captacion_archivos.findUnique({ where: { campana: slug } })) throw err('Tiene un PDF subido: ciérrala en lugar de borrarla')
    await prisma.captacion_campanas.delete({ where: { slug } })
  },
})
