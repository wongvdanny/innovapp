import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Seo from '../../components/Seo'
import Pagina, { Casillas } from '../../components/acertijos/Pagina'
import { COMPRAS, TEXTO_NOVEDADES, validarSolicitud } from '../../lib/captacion/acertijos'
import { CONTACT_EMAIL, LEGAL_OWNER, LEGAL_TRADE_NAME } from '../../lib/constants'

// Solucionario del libro «101 acertijos» (Serie 1). El libro impreso lleva esta URL y su QR: no cambiarla.

const AVISOS: Record<string, string> = {
  invalido: 'Ese enlace de descarga no es válido. Pide las soluciones otra vez y te enviamos uno nuevo.',
  'sin-archivo': 'El PDF no está disponible en este momento. Vuelve a probar en un rato.',
}

export default function Acertijos() {
  const router = useRouter()
  const [f, setF] = useState({ nombre: '', email: '', compra: '', privacidad: false, novedades: false, website: '' })
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [medio, setMedio] = useState('')
  useEffect(() => { setMedio(new URLSearchParams(window.location.search).get('utm_source') ?? '') }, [])
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF(x => ({ ...x, [k]: v }))

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (enviando) return
    const r = validarSolicitud(f)
    if ('error' in r) return setError(r.error)
    setEnviando(true); setError('')
    try {
      const res = await fetch('/api/captacion/acertijos', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, medio }),
      })
      const d = (await res.json().catch(() => ({}))) as { error?: string }
      if (res.ok) return void router.push(`/acertijos-s1/gracias${f.novedades ? '?novedades=1' : ''}`)
      setError(d.error || 'No se ha podido enviar. Inténtalo de nuevo en unos minutos.')
    } catch {
      setError('No se ha podido enviar. Revisa tu conexión e inténtalo de nuevo.')
    }
    setEnviando(false)
  }

  const aviso = AVISOS[String(router.query.enlace ?? '')]
  const llenas = (f.nombre.trim() ? 3 : 0) + (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()) ? 3 : 0) + (f.privacidad ? 2 : 0)

  return (
    <Pagina>
      <Seo title="Soluciones del libro «101 acertijos» | Innovapp" canonical="/acertijos-s1"
        description="Consigue el solucionario de «101 acertijos» (Serie 1, primera edición), de Mr. Wong: te enviamos el PDF con las 101 respuestas por email." />
      <h1>Las soluciones de «101 acertijos»</h1>
      <p className="ac-intro">Dinos a qué correo te las enviamos y recibirás un PDF con las 101 respuestas. Son las de la Serie 1, primera edición, de Mr. Wong.</p>
      {aviso && <p className="ac-error" role="alert">{aviso}</p>}
      <div className="ac-tarjeta">
        <Casillas palabra="SOLUCIÓN" llenas={llenas} />
        <form onSubmit={enviar} noValidate>
          {/* honeypot: invisible para personas */}
          <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}>
            <label htmlFor="ac-website">No rellenar este campo</label>
            <input id="ac-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={f.website} onChange={e => set('website', e.target.value)} />
          </div>
          <div className="ac-campo">
            <label htmlFor="ac-nombre">Nombre</label>
            <input id="ac-nombre" name="nombre" autoComplete="given-name" required maxLength={120} value={f.nombre} onChange={e => set('nombre', e.target.value)} />
          </div>
          <div className="ac-campo">
            <label htmlFor="ac-email">Email</label>
            <input id="ac-email" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" required maxLength={200} value={f.email} onChange={e => set('email', e.target.value)} />
          </div>
          <div className="ac-campo">
            <label htmlFor="ac-compra">¿Dónde compraste el libro? (opcional)</label>
            <select id="ac-compra" name="compra" value={f.compra} onChange={e => set('compra', e.target.value)}>
              <option value="">Elige una opción</option>
              {Object.entries(COMPRAS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
            </select>
          </div>
          <label className="ac-check">
            <input type="checkbox" name="privacidad" required checked={f.privacidad} onChange={e => set('privacidad', e.target.checked)} />
            {/* Mismo texto que TEXTO_PRIVACIDAD (lib/captacion/acertijos.ts), que es el que se guarda */}
            <span>Tengo 14 años o más y he leído y acepto la <a href="/privacidad" target="_blank" rel="noopener noreferrer">política de privacidad</a>.</span>
          </label>
          <label className="ac-check">
            <input type="checkbox" name="novedades" checked={f.novedades} onChange={e => set('novedades', e.target.checked)} />
            <span>{TEXTO_NOVEDADES} (opcional)</span>
          </label>
          {error && <p className="ac-error" role="alert">{error}</p>}
          <button type="submit" className="ac-boton" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviarme las soluciones'}</button>
          <p className="ac-peq">Si tienes menos de 14 años, pide a un adulto que lo rellene por ti.</p>
          <p className="ac-peq">
            Responsable: {LEGAL_OWNER} ({LEGAL_TRADE_NAME}). Usamos tus datos para enviarte el solucionario y, si lo aceptas, novedades.
            Puedes acceder a ellos, corregirlos o borrarlos escribiendo a {CONTACT_EMAIL}.
          </p>
        </form>
      </div>
    </Pagina>
  )
}
