import { useEffect, useState } from 'react'
import { CircleCheck, MessageCircle } from 'lucide-react'
import Icono from '../Icono'
import { useRecaptcha } from '../Recaptcha'
import { track } from '../../lib/track'
import { CLINICA_ACENTO, CLINICA_ACENTO_TEXTO, CLINICA_DEMO_URL, CLINICA_DEMO_WHATSAPP, waLink } from '../../lib/constants'
import { LICENCIAS_CLINICA, PROFESIONALES_CLINICA, SECTORES_CLINICA } from '../../lib/clinicas-sectores'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const EVENTO = 'clinica-demo'
export const MENSAJE_ACCESO_DEMO = 'Quiero acceso a la demo'

type Prerelleno = { licencia?: string; mensaje?: string }

/** Lleva al formulario #demo y, si se indica, preselecciona la licencia o rellena el mensaje. */
export function irADemo(detalle: Prerelleno = {}) {
  window.dispatchEvent(new CustomEvent<Prerelleno>(EVENTO, { detail: detalle }))
  document.getElementById('demo')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  history.replaceState(null, '', '#demo')
}

/** Props de un enlace a #demo: funciona sin JS (ancla) y con JS prerrellena el formulario. */
export function enlaceDemo(detalle: Prerelleno = {}) {
  return {
    href: '#demo',
    onClick: (e: React.MouseEvent) => { e.preventDefault(); irADemo(detalle) },
  }
}

/** «Probar la demo»: la URL de la demo si existe; si no, el formulario con «Quiero acceso a la demo». */
export function enlaceProbarDemo() {
  return CLINICA_DEMO_URL
    ? { href: CLINICA_DEMO_URL, target: '_blank', rel: 'noopener noreferrer' }
    : enlaceDemo({ mensaje: MENSAJE_ACCESO_DEMO })
}

const vacio = (sector = '') => ({
  nombre: '', centro: '', sector, profesionales: '', licencia: '', telefono: '', email: '', mensaje: '',
  privacidad: false, comerciales: false, website: '',
})

const lbl: React.CSSProperties = { display: 'block', fontSize: 13, fontWeight: 700, color: '#1e1e1e', marginBottom: 6 }
const campo: React.CSSProperties = { width: '100%', padding: '12px 14px', borderRadius: 10, border: '1.5px solid var(--gris-200)', fontSize: 15, fontFamily: 'inherit', color: '#1e1e1e', background: 'white', boxSizing: 'border-box' }

export default function FormularioDemo({ sectorInicial = '' }: { sectorInicial?: string }) {
  const [form, setForm] = useState(() => vacio(sectorInicial))
  const [estado, setEstado] = useState<'idle' | 'enviando' | 'ok' | 'error'>('idle')
  const [error, setError] = useState('')
  const captcha = useRecaptcha()

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm(f => ({ ...f, [k]: v }))

  useEffect(() => {
    const h = (e: Event) => {
      const d = (e as CustomEvent<Prerelleno>).detail ?? {}
      setEstado(s => (s === 'ok' ? 'idle' : s))
      setForm(f => ({
        ...f,
        ...(d.licencia ? { licencia: d.licencia } : {}),
        ...(d.mensaje && !f.mensaje.trim() ? { mensaje: d.mensaje } : {}),
      }))
    }
    window.addEventListener(EVENTO, h)
    return () => window.removeEventListener(EVENTO, h)
  }, [])

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (estado === 'enviando') return
    const f = form
    const falta = !f.nombre.trim() || !f.centro.trim() || !f.sector || !f.profesionales || !f.telefono.trim() || !f.email.trim()
    if (falta) { setEstado('error'); setError('Rellena los campos marcados con *.'); return }
    if (!EMAIL_RE.test(f.email.trim())) { setEstado('error'); setError('El email no tiene un formato válido.'); return }
    if (!f.privacidad) { setEstado('error'); setError('Debes aceptar la política de privacidad.'); return }
    const recaptchaToken = captcha.token()
    if (captcha.activo && !recaptchaToken) { setEstado('error'); setError('Marca la casilla "No soy un robot" antes de enviar.'); return }

    setEstado('enviando'); setError('')
    try {
      const res = await fetch('/api/clinicas-demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: f.nombre.trim(), centro: f.centro.trim(), sector: f.sector, profesionales: f.profesionales,
          licencia: f.licencia, telefono: f.telefono.trim(), email: f.email.trim(), mensaje: f.mensaje.trim(),
          privacidad: f.privacidad, comerciales: f.comerciales, website: f.website,
          pagina: window.location.pathname, recaptchaToken,
        }),
      })
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(data.error || '')
      }
      track('clinica_demo_submit', { sector: f.sector })
      setEstado('ok')
      setForm(vacio(sectorInicial))
    } catch (err) {
      setEstado('error')
      setError((err as Error).message || 'No se ha podido enviar la solicitud. Inténtalo de nuevo en unos minutos.')
    } finally {
      captcha.reset()
    }
  }

  const enviando = estado === 'enviando'
  const probar = enlaceProbarDemo()

  return (
    <div className="cl-demo-grid">
      <div>
        <h2 style={{ fontSize: 'clamp(24px,3.5vw,36px)', fontWeight: 800, letterSpacing: -1, color: '#1e1e1e', margin: '0 0 14px' }}>
          Solicita una demostración de 20 minutos
        </h2>
        <p style={{ fontSize: 16, color: 'var(--gris-600)', lineHeight: 1.7, margin: '0 0 20px' }}>
          Te enseñamos Innovapp Clínica configurado para tu especialidad y resolvemos tus dudas sobre la implantación y las licencias.
        </p>
        <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px', display: 'grid', gap: 10, fontSize: 15, color: '#1e1e1e' }}>
          {['Pago único por licencia, sin suscripción', 'Implantación incluida', 'Una instalación por centro'].map(t => (
            <li key={t} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <span style={{ color: CLINICA_ACENTO_TEXTO, display: 'flex' }}><Icono icono={CircleCheck} size={18} /></span>{t}
            </li>
          ))}
        </ul>
        <a {...probar} style={{ display: 'inline-block', fontSize: 15, fontWeight: 700, color: CLINICA_ACENTO_TEXTO, textDecoration: 'underline', marginBottom: 12 }}>
          Pruébalo con datos ficticios de tu sector →
        </a>
        {CLINICA_DEMO_WHATSAPP && (
          <div>
            <a href={waLink('Hola, quiero probar el agente de Innovapp Clínica', CLINICA_DEMO_WHATSAPP)} target="_blank" rel="noopener noreferrer" data-cta="clinicas_demo_agente"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 8, padding: '11px 18px', borderRadius: 10, border: `1.5px solid ${CLINICA_ACENTO}`, color: CLINICA_ACENTO_TEXTO, fontWeight: 700, fontSize: 15 }}>
              <Icono icono={MessageCircle} size={18} />Habla con el agente por WhatsApp
            </a>
          </div>
        )}
      </div>

      <div style={{ background: 'white', border: '1px solid var(--gris-200)', borderRadius: 20, padding: 'clamp(20px,4vw,36px)', boxShadow: 'var(--sombra-md)' }}>
        {estado === 'ok' ? (
          <div role="status" style={{ textAlign: 'center', padding: '24px 8px' }}>
            <div style={{ color: CLINICA_ACENTO_TEXTO, display: 'flex', justifyContent: 'center', marginBottom: 14 }}><Icono icono={CircleCheck} size={52} /></div>
            <h3 style={{ fontSize: 22, fontWeight: 800, color: '#1e1e1e', margin: '0 0 10px' }}>¡Solicitud enviada!</h3>
            <p style={{ fontSize: 15, color: 'var(--gris-600)', lineHeight: 1.7, margin: '0 0 20px' }}>
              Gracias. Te escribimos o te llamamos para acordar la demostración.
            </p>
            <button type="button" onClick={() => setEstado('idle')}
              style={{ padding: '11px 22px', borderRadius: 10, border: '1.5px solid var(--gris-200)', background: 'white', fontSize: 14, fontWeight: 600, color: '#1e1e1e', cursor: 'pointer' }}>
              Enviar otra solicitud
            </button>
          </div>
        ) : (
          <form onSubmit={enviar} onFocus={captcha.cargar} noValidate aria-label="Solicitar demostración de Innovapp Clínica">
            <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}>
              <label htmlFor="cl-website">No rellenar este campo</label>
              <input id="cl-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={form.website} onChange={e => set('website', e.target.value)} />
            </div>
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="cl-fila">
                <div>
                  <label style={lbl} htmlFor="cl-nombre">Nombre *</label>
                  <input id="cl-nombre" autoComplete="name" style={campo} value={form.nombre} onChange={e => set('nombre', e.target.value)} disabled={enviando} required />
                </div>
                <div>
                  <label style={lbl} htmlFor="cl-centro">Centro *</label>
                  <input id="cl-centro" autoComplete="organization" style={campo} value={form.centro} onChange={e => set('centro', e.target.value)} disabled={enviando} required />
                </div>
              </div>
              <div className="cl-fila">
                <div>
                  <label style={lbl} htmlFor="cl-sector">Sector *</label>
                  <select id="cl-sector" style={campo} value={form.sector} onChange={e => set('sector', e.target.value)} disabled={enviando} required>
                    <option value="">Elige tu sector</option>
                    {SECTORES_CLINICA.map(s => <option key={s.slug} value={s.nombre}>{s.nombre}</option>)}
                  </select>
                </div>
                <div>
                  <label style={lbl} htmlFor="cl-profesionales">Nº de profesionales *</label>
                  <select id="cl-profesionales" style={campo} value={form.profesionales} onChange={e => set('profesionales', e.target.value)} disabled={enviando} required>
                    <option value="">Elige una opción</option>
                    {PROFESIONALES_CLINICA.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label style={lbl} htmlFor="cl-licencia">Licencia de interés</label>
                <select id="cl-licencia" style={campo} value={form.licencia} onChange={e => set('licencia', e.target.value)} disabled={enviando}>
                  <option value="">Aún no lo sé (opcional)</option>
                  {LICENCIAS_CLINICA.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <div className="cl-fila">
                <div>
                  <label style={lbl} htmlFor="cl-telefono">Teléfono *</label>
                  <input id="cl-telefono" type="tel" autoComplete="tel" style={campo} value={form.telefono} onChange={e => set('telefono', e.target.value)} disabled={enviando} required />
                </div>
                <div>
                  <label style={lbl} htmlFor="cl-email">Email *</label>
                  <input id="cl-email" type="email" autoComplete="email" style={campo} value={form.email} onChange={e => set('email', e.target.value)} disabled={enviando} required />
                </div>
              </div>
              <div>
                <label style={lbl} htmlFor="cl-mensaje">Mensaje</label>
                <textarea id="cl-mensaje" rows={3} style={{ ...campo, resize: 'vertical' }} value={form.mensaje} onChange={e => set('mensaje', e.target.value)} disabled={enviando}
                  placeholder="Opcional: qué programa usáis ahora, qué os gustaría resolver…" />
              </div>

              <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13, color: 'var(--gris-600)', lineHeight: 1.5, cursor: 'pointer' }}>
                <input type="checkbox" checked={form.privacidad} onChange={e => set('privacidad', e.target.checked)} disabled={enviando}
                  style={{ marginTop: 2, width: 16, height: 16, flexShrink: 0, accentColor: CLINICA_ACENTO }} />
                <span>He leído y acepto la <a href="/privacidad" target="_blank" rel="noopener noreferrer" style={{ color: CLINICA_ACENTO_TEXTO, fontWeight: 600 }}>política de privacidad</a>. *</span>
              </label>
              <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13, color: 'var(--gris-600)', lineHeight: 1.5, cursor: 'pointer' }}>
                <input type="checkbox" checked={form.comerciales} onChange={e => set('comerciales', e.target.checked)} disabled={enviando}
                  style={{ marginTop: 2, width: 16, height: 16, flexShrink: 0, accentColor: CLINICA_ACENTO }} />
                <span>Quiero recibir comunicaciones comerciales de Innovapp (opcional).</span>
              </label>

              {captcha.widget}

              {estado === 'error' && (
                <p role="alert" style={{ fontSize: 13, color: '#991b1b', background: '#fff1f2', border: '1px solid #fca5a5', borderRadius: 10, padding: '10px 14px', margin: 0 }}>{error}</p>
              )}

              <button type="submit" disabled={enviando}
                style={{ padding: '14px 28px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg,#f4a15c,#ee7528)', color: '#1e1e1e', fontFamily: 'inherit', fontSize: 16, fontWeight: 700, cursor: enviando ? 'default' : 'pointer', opacity: enviando ? 0.75 : 1 }}>
                {enviando ? 'Enviando…' : 'Solicitar demostración'}
              </button>
            </div>
          </form>
        )}
      </div>

      <style>{`
        .cl-demo-grid { display: grid; gap: 32px; align-items: start; }
        .cl-fila { display: grid; gap: 14px; }
        @media (min-width: 600px) { .cl-fila { grid-template-columns: 1fr 1fr; } }
        @media (min-width: 960px) { .cl-demo-grid { grid-template-columns: minmax(0,1fr) minmax(0,1.3fr); gap: 48px; } }
      `}</style>
    </div>
  )
}
