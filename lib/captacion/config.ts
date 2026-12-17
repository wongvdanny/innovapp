// Captación: constantes y funciones puras. Sin imports de servidor. Las campañas se crean en
// /admin/captacion?tab=campanas (tabla captacion_campanas).

export const ACERTIJOS = 'acertijos-s1'
export const WEBGRATIS = 'webgratis-2026' // PROMO_SLUG de lib/promo/config.ts: sus datos están en PromoEntry

/** utm_source → medio: minúsculas y sin símbolos raros; vacío → «directo». */
export const normalizarMedio = (v: unknown) =>
  (typeof v === 'string' ? v.toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40) : '') || 'directo'

/** «Sorteo de Verano 2027» → «sorteo-de-verano-2027». */
export const aSlug = (v: string) =>
  v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-+|-+$/g, '')

const MAX_CAMPOS = 50
/** Campos con significado propio; cualquier otro que llegue se guarda en «datos». */
const RESERVADOS = ['campana', 'medio', 'nombre', 'email', 'telefono', 'consentimiento', 'novedades', 'textoNovedades', 'website', 'datos']

/** Campos libres del formulario: los sueltos y los de un objeto «datos», como texto. Los vacíos se omiten. */
export function camposLibres(b: Record<string, unknown>): Record<string, string> {
  const sueltos = Object.entries(b).filter(([k]) => !RESERVADOS.includes(k))
  const anidados = b.datos && typeof b.datos === 'object' && !Array.isArray(b.datos) ? Object.entries(b.datos) : []
  const aTexto = (v: unknown) => v === true ? 'Sí' : v === false ? 'No' : Array.isArray(v) ? v.join(', ') : v && typeof v === 'object' ? JSON.stringify(v) : String(v ?? '')
  return Object.fromEntries([...sueltos, ...anidados]
    .map(([k, v]) => [k.trim().slice(0, 80), aTexto(v).trim().slice(0, 5000)])
    .filter(([k, v]) => k && v).slice(0, MAX_CAMPOS))
}
