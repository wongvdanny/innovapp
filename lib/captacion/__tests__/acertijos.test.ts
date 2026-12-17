import { describe, expect, it } from 'vitest'
import { validarSolicitud } from '../acertijos'
import { WEBGRATIS, aSlug, camposLibres, normalizarMedio } from '../config'
import { aCsv } from '../csv'
import { PROMO_SLUG } from '../../promo/config'

const base = { nombre: ' Ana ', email: ' Ana@Correo.ES ', privacidad: true }

describe('solicitud del solucionario', () => {
  it('limpia los datos y deja las novedades desmarcadas por defecto', () => {
    expect(validarSolicitud(base)).toEqual({ ok: true, valor: { nombre: 'Ana', email: 'ana@correo.es', compra: null, novedades: false } })
  })
  it('exige nombre, email válido y privacidad', () => {
    expect(validarSolicitud({ ...base, nombre: ' ' }).ok).toBe(false)
    expect(validarSolicitud({ ...base, email: 'ana@' }).ok).toBe(false)
    expect(validarSolicitud({ ...base, privacidad: 'true' }).ok).toBe(false)
  })
  it('descarta un lugar de compra desconocido', () => {
    const r = validarSolicitud({ ...base, compra: 'toString' })
    expect(r.ok && r.valor.compra).toBe(null)
  })
})

describe('captación', () => {
  it('normaliza el medio', () => {
    expect(normalizarMedio('Insta gram<')).toBe('instagram')
    expect(normalizarMedio(undefined)).toBe('directo')
  })
  it('guarda cualquier campo del formulario como texto, sin los reservados ni los vacíos', () => {
    expect(camposLibres({ campana: 'x', email: 'a@b.es', website: '', Talla: 'M', acepta: true, gustos: ['a', 'b'], vacio: '', datos: { Edad: 30 } }))
      .toEqual({ Talla: 'M', acepta: 'Sí', gustos: 'a, b', Edad: '30' })
  })
  it('crea identificadores de campaña', () => { expect(aSlug(' ¡Sorteo de Navidad: 2027! ')).toBe('sorteo-de-navidad-2027') })
  it('neutraliza fórmulas en el CSV', () => { expect(aCsv([['=1+1', 'a"b']])).toContain(`"'=1+1";"a""b"`) })
  it('usa el mismo slug que la promo', () => { expect(WEBGRATIS).toBe(PROMO_SLUG) })
})
