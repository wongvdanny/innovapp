// Campañas de captación que se ven en /admin/captacion. Sin imports de servidor.
// Para añadir una: una entrada aquí, su página con formulario y su API, que guarda en
// captacion_registros con este slug. Lo específico de cada formulario va en «datos».

export interface Campana {
  nombre: string
  tipo: string
  /** Página pública. */
  ruta: string
  /** Entrega un PDF que se sube desde el panel. */
  pdf?: boolean
  /** Etiquetas de las claves de «datos», para la ficha del panel. */
  campos?: Record<string, string>
}

export const ACERTIJOS = 'acertijos-s1'
export const WEBGRATIS = 'webgratis-2026' // PROMO_SLUG de lib/promo/config.ts: sus datos están en PromoEntry

export const CAMPANAS: Record<string, Campana> = {
  [ACERTIJOS]: { nombre: 'Libro «101 acertijos»', tipo: 'Libro', ruta: '/acertijos-s1', pdf: true, campos: { compra: 'Dónde lo compró' } },
  [WEBGRATIS]: { nombre: '4 webs gratis + IA', tipo: 'Promoción', ruta: '/webgratis' },
}

export const nombreCampana = (slug: string) => CAMPANAS[slug]?.nombre ?? slug

/** utm_source → medio: minúsculas y sin símbolos raros; vacío → «directo». */
export const normalizarMedio = (v: unknown) =>
  (typeof v === 'string' ? v.toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40) : '') || 'directo'
