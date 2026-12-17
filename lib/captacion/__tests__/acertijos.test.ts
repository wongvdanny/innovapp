import { describe, expect, it } from 'vitest'
import { validarSolicitud } from '../acertijos'
import { WEBGRATIS, normalizarMedio } from '../config'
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
  it('neutraliza fórmulas en el CSV', () => { expect(aCsv([['=1+1', 'a"b']])).toContain(`"'=1+1";"a""b"`) })
  it('usa el mismo slug que la promo', () => { expect(WEBGRATIS).toBe(PROMO_SLUG) })
})
