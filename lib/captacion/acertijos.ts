// Solucionario de «101 acertijos» (/acertijos-s1): textos y validación compartidos por el
// formulario y la API. Sin imports de servidor.
import { EMAIL_RE, normalizarEmail } from '../newsletter/tipos'

export const COMPRAS = { amazon: 'Amazon', otro: 'En otro sitio', regalo: 'Me lo regalaron' } as const

/** Textos exactos de las casillas: se guardan como prueba del consentimiento. */
export const TEXTO_PRIVACIDAD = 'Tengo 14 años o más y he leído y acepto la política de privacidad.'
export const TEXTO_NOVEDADES = 'Quiero recibir por email novedades de Innovapp y avisos de los próximos libros. Puedo darme de baja en cualquier momento.'

export interface SolicitudSolucionario { nombre: string; email: string; compra: keyof typeof COMPRAS | null; novedades: boolean }

export function validarSolicitud(b: Record<string, unknown>): { ok: true; valor: SolicitudSolucionario } | { ok: false; error: string } {
  const nombre = typeof b.nombre === 'string' ? b.nombre.trim() : ''
  const email = normalizarEmail(b.email)
  if (!nombre) return { ok: false, error: 'Escribe tu nombre.' }
  if (nombre.length > 120) return { ok: false, error: 'El nombre es demasiado largo.' }
  if (!EMAIL_RE.test(email) || email.length > 200) return { ok: false, error: 'Revisa el email: ahí te enviamos las soluciones.' }
  if (b.privacidad !== true) return { ok: false, error: 'Para enviarte las soluciones tienes que aceptar la política de privacidad.' }
  const compra = typeof b.compra === 'string' && Object.prototype.hasOwnProperty.call(COMPRAS, b.compra) ? (b.compra as keyof typeof COMPRAS) : null
  return { ok: true, valor: { nombre, email, compra, novedades: b.novedades === true } }
}
