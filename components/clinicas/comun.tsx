import { Activity, Brain, Car, Smile, Sparkles, Stethoscope, type LucideIcon } from 'lucide-react'
import { CLINICA_ACENTO, CLINICA_ACENTO_TEXTO } from '../../lib/constants'
import type { SlugSector } from '../../lib/clinicas-sectores'

// Estilos e iconos compartidos por /clinicas y /clinicas/[sector].

export const ICONOS_SECTOR: Record<SlugSector, LucideIcon> = {
  dental: Smile, estetica: Sparkles, fisioterapia: Activity, psicologia: Brain, 'accidentes-trafico': Car, general: Stethoscope,
}

export const h2: React.CSSProperties = { fontSize: 'clamp(24px,3.5vw,36px)', fontWeight: 800, letterSpacing: -1, color: '#1e1e1e', margin: '0 0 14px' }
export const intro: React.CSSProperties = { fontSize: 16, color: 'var(--gris-600)', lineHeight: 1.7, margin: '0 auto 32px', maxWidth: 680 }
export const tarjeta: React.CSSProperties = { background: 'white', border: '1px solid var(--gris-200)', borderRadius: 'var(--radio-lg)', padding: 24 }
export const icono: React.CSSProperties = { width: 46, height: 46, borderRadius: 'var(--radio-md)', background: 'rgba(15,157,138,.1)', color: CLINICA_ACENTO_TEXTO, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }
export const ctaPrincipal: React.CSSProperties = { padding: '15px 26px', borderRadius: 12, background: 'linear-gradient(135deg,#f4a15c,#ee7528)', color: '#1e1e1e', fontWeight: 700, fontSize: 16, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }
export const ctaSecundarioOscuro: React.CSSProperties = { padding: '15px 26px', borderRadius: 12, border: '1.5px solid rgba(255,255,255,.3)', background: 'rgba(255,255,255,.06)', color: 'white', fontWeight: 600, fontSize: 16, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }
export const etiqueta: React.CSSProperties = { display: 'inline-block', fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: CLINICA_ACENTO_TEXTO, marginBottom: 10 }
export const FONDO_HERO = 'linear-gradient(160deg,#12181a 0%,#14201f 60%,#0d2e29 100%)'
export const ACENTO_SOBRE_OSCURO = '#5fd4c3'

export function Check({ children }: { children: React.ReactNode }) {
  return (
    <li style={{ display: 'flex', gap: 10, fontSize: 15, color: 'var(--gris-600)', lineHeight: 1.55 }}>
      <span aria-hidden style={{ color: CLINICA_ACENTO_TEXTO, fontWeight: 800 }}>✓</span><span>{children}</span>
    </li>
  )
}

export const ESTILOS_CLINICAS = `
  .cl-hero { max-width: 1160px; margin: 0 auto; display: grid; gap: 40px; align-items: center; }
  .cl-ctas { display: flex; flex-direction: column; gap: 12px; }
  .cl-grid2, .cl-grid3, .cl-grid4 { display: grid; gap: 16px; }
  .cl-dos { max-width: 1100px; margin: 0 auto; display: grid; gap: 40px; align-items: center; }
  .cl-sector { transition: border-color .2s, transform .2s; }
  .cl-sector:hover { border-color: ${CLINICA_ACENTO} !important; transform: translateY(-2px); }
  @media (min-width: 600px) {
    .cl-ctas { flex-direction: row; flex-wrap: wrap; }
    .cl-grid2, .cl-grid3, .cl-grid4 { grid-template-columns: repeat(2, 1fr); gap: 20px; }
  }
  @media (min-width: 960px) {
    .cl-hero { grid-template-columns: minmax(0,1.05fr) minmax(0,1fr); gap: 48px; }
    .cl-dos { grid-template-columns: minmax(0,0.9fr) minmax(0,1.1fr); gap: 56px; }
    .cl-grid3 { grid-template-columns: repeat(3, 1fr); }
    .cl-grid4 { grid-template-columns: repeat(4, 1fr); }
  }
`
