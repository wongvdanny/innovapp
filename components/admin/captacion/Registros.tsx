import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Button, Column, DataTable, EmptyState, Field, KpiCard, KpiGrid, Modal, Notice, Section, Tono, fecha, useFlash } from '../ui'

type Registro = {
  id: string; campana: string; medio: string; nombre: string | null; email: string | null; telefono: string | null; datos: Record<string, string>; novedades: boolean
  consentimiento_texto: string; ip: string | null; enviado_at: string | null; descargas: number; descargado_at: string | null
  notas: string | null; created_at: string; boletin: string | null; editable: boolean
}
type Campana = { slug: string; nombre: string; tipo: string; entrega_pdf: boolean }
type Pdf = { campana: string; archivo: { nombre: string; bytes: number; subido_at: string } | null }

const API = '/api/admin/captacion'
const BOLETIN: Record<string, [string, Tono]> = { confirmado: ['Confirmada', 'ok'], pendiente: ['Sin confirmar', 'warn'], baja: ['Baja', 'neutro'], rebotado: ['Rebotado', 'err'] }
const tamano = (b: number) => (b >= 1048576 ? `${(b / 1048576).toLocaleString('es-ES', { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)
const fechaHora = (iso: string) => new Date(iso).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })

async function llamar(url: string, init?: RequestInit) {
  const res = await fetch(url, init)
  const d = await res.json().catch(() => ({}))
  return { ok: res.ok, d, error: d.error || `Error ${res.status}` }
}
const json = (method: string, body: unknown): RequestInit => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

function Novedades({ r }: { r: Registro }) {
  if (!r.novedades) return <span className="adm-muted">No</span>
  const [t, tono] = BOLETIN[r.boletin ?? ''] ?? ['Sin confirmar', 'warn' as Tono]
  return <Badge tone={tono}>{t}</Badge>
}

function FilaPdf({ p, nombre, alTerminar }: { p: Pdf; nombre: string; alTerminar: (ok: boolean, msg: string) => void }) {
  const [subiendo, setSubiendo] = useState(false)
  const subir = async (f?: File) => {
    if (!f) return
    setSubiendo(true)
    const body = new FormData()
    body.append('archivo', f)
    const r = await llamar(`${API}/pdf?campana=${p.campana}`, { method: 'POST', body })
    setSubiendo(false)
    alTerminar(r.ok, r.ok ? 'PDF guardado. Los enlaces ya enviados descargan esta versión.' : r.error)
  }
  return (
    <div className="adm-fila" style={{ justifyContent: 'space-between' }}>
      <div>
        <div className="adm-fuerte">{nombre}</div>
        <div className="adm-muted adm-peq">{p.archivo ? `${p.archivo.nombre} · ${tamano(p.archivo.bytes)} · subido el ${fecha(p.archivo.subido_at)}` : 'Sin PDF'}</div>
      </div>
      <div className="adm-fila">
        {p.archivo && <a className="adm-btn peq" href={`${API}/pdf?campana=${p.campana}`} target="_blank" rel="noopener noreferrer">Ver PDF</a>}
        <label className={`adm-btn peq${p.archivo ? '' : ' primario'}`} style={{ cursor: 'pointer' }}>
          {subiendo ? 'Subiendo…' : p.archivo ? 'Cambiar PDF' : 'Subir PDF'}
          <input type="file" accept="application/pdf" className="sr-only" disabled={subiendo} onChange={e => { subir(e.target.files?.[0]); e.target.value = '' }} />
        </label>
      </div>
    </div>
  )
}

function Ficha({ r, campana, onCerrar, onHecho }: { r: Registro; campana?: Campana; onCerrar: () => void; onHecho: (msg: string) => void }) {
  const [notas, setNotas] = useState(r.notas ?? '')
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const hacer = async (url: string, init: RequestInit, msg: string) => {
    setOcupado(true); setError('')
    const x = await llamar(url, init)
    setOcupado(false)
    if (x.ok) onHecho(msg); else setError(x.error)
  }
  return (
    <Modal title={r.nombre || r.email || r.telefono} onClose={onCerrar} width={600}>
      <div className="adm-stack" style={{ gap: 14 }}>
        <p className="adm-muted" style={{ margin: 0, lineHeight: 1.7 }}>
          {[r.email, r.telefono].filter(Boolean).join(' · ')}<br />
          {campana?.nombre ?? r.campana} · medio: {r.medio} · {fechaHora(r.created_at)}
          {campana?.entrega_pdf && <><br />{r.enviado_at ? `Último envío: ${fechaHora(r.enviado_at)}` : 'Email sin enviar'} · {r.descargado_at ? `Descargas: ${r.descargas} (última, ${fechaHora(r.descargado_at)})` : 'sin descargas'}</>}
        </p>
        {Object.entries(r.datos ?? {}).map(([k, v]) => <div key={k}><span className="adm-muted">{k}:</span> {String(v)}</div>)}
        <div>
          <div className="adm-fuerte" style={{ marginBottom: 4 }}>Consentimiento</div>
          <p className="adm-muted adm-peq" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{r.consentimiento_texto}{r.ip && `\nIP: ${r.ip}`}</p>
        </div>
        {r.editable ? (
          <Field label="Notas internas"><textarea className="adm-input" rows={3} value={notas} onChange={e => setNotas(e.target.value)} /></Field>
        ) : <p className="adm-muted" style={{ margin: 0 }}>Esta inscripción se gestiona en la pestaña «Webgratis».</p>}
        {error && <p className="adm-err" style={{ margin: 0 }}>{error}</p>}
        {r.editable && (
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <Button variant="peligro" disabled={ocupado} style={{ marginRight: 'auto' }}
              onClick={() => window.confirm(`¿Borrar el registro de ${r.nombre || r.email || r.telefono}? No se puede deshacer y su enlace de descarga dejará de funcionar.`) && hacer(`${API}?id=${r.id}`, { method: 'DELETE' }, 'Registro borrado')}>Borrar</Button>
            {campana?.entrega_pdf && r.email && <Button disabled={ocupado} onClick={() => hacer(API, json('POST', { id: r.id }), `Email reenviado a ${r.email}`)}>Reenviar email</Button>}
            <Button variant="primario" disabled={ocupado} onClick={() => hacer(API, json('PUT', { id: r.id, notas }), 'Notas guardadas')}>Guardar notas</Button>
          </div>
        )}
      </div>
    </Modal>
  )
}

/** Pestaña «Registros» de /admin/captacion: todas las campañas en una sola lista. */
export default function Registros() {
  const [registros, setRegistros] = useState<Registro[] | null>(null)
  const [archivos, setArchivos] = useState<Pdf[]>([])
  const [campanas, setCampanas] = useState<Campana[]>([])
  const [f, setF] = useState({ q: '', campana: '', medio: '' })
  const [abierto, setAbierto] = useState<Registro | null>(null)
  const { show, Flash } = useFlash()

  const cargar = useCallback(async () => {
    const r = await llamar(API)
    if (!r.ok) return show(false, `No se han podido cargar los registros: ${r.error}`)
    setRegistros(r.d.registros); setArchivos(r.d.archivos); setCampanas(r.d.campanas)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { cargar() }, [cargar])

  const campana = (slug: string) => campanas.find(c => c.slug === slug)
  const nombreCampana = (slug: string) => campana(slug)?.nombre ?? slug
  const todos = useMemo(() => registros ?? [], [registros])
  const medios = useMemo(() => Array.from(new Set(todos.map(r => r.medio))).sort(), [todos])
  const filtrados = useMemo(() => {
    const q = f.q.trim().toLowerCase()
    return todos.filter(r => (!f.campana || r.campana === f.campana) && (!f.medio || r.medio === f.medio)
      && (!q || `${r.nombre ?? ''} ${r.email ?? ''} ${r.telefono ?? ''} ${Object.values(r.datos ?? {}).join(' ')}`.toLowerCase().includes(q)))
  }, [todos, f])
  const conPdf = filtrados.filter(r => campana(r.campana)?.entrega_pdf)
  const semana = filtrados.filter(r => Date.now() - new Date(r.created_at).getTime() < 7 * 864e5).length
  const set = (k: keyof typeof f, v: string) => setF(x => ({ ...x, [k]: v }))
  const hecho = (ok: boolean, msg: string) => { show(ok, msg); if (ok) cargar() }

  const columnas: Column<Registro>[] = [
    { key: 'n', header: 'Nombre', render: r => <><div className="adm-fuerte">{r.nombre || 'Sin nombre'}</div><div className="adm-muted adm-peq">{r.email ?? r.telefono}</div></> },
    { key: 'c', header: 'Campaña', render: r => nombreCampana(r.campana) },
    { key: 'm', header: 'Medio', render: r => r.medio },
    { key: 'd', header: 'Datos', render: r => Object.values(r.datos ?? {}).slice(0, 2).join(' · ') || <span className="adm-muted">—</span> },
    { key: 'p', header: 'PDF', render: r => !campana(r.campana)?.entrega_pdf ? <span className="adm-muted">—</span>
      : r.descargas ? <Badge tone="ok">Descargado</Badge> : r.enviado_at ? <Badge tone="info">Enviado</Badge> : <Badge tone="err">Sin enviar</Badge> },
    { key: 'b', header: 'Novedades', render: r => <Novedades r={r} /> },
    { key: 'f', header: 'Registro', render: r => fechaHora(r.created_at) },
  ]

  return (
    <div className="adm-stack">
      <Flash />
      {archivos.filter(a => !a.archivo).map(a => (
        <Notice key={a.campana} tone="aviso">Falta el PDF de {nombreCampana(a.campana)}. Hasta que lo subas, quien rellene el formulario verá un error y su registro quedará como «Sin enviar».</Notice>
      ))}
      <KpiGrid>
        <KpiCard label="Registros" value={filtrados.length} note={f.campana ? nombreCampana(f.campana) : 'Todas las campañas'} />
        <KpiCard label="Últimos 7 días" value={semana} />
        <KpiCard label="PDF descargado" value={conPdf.filter(r => r.descargas > 0).length} note={conPdf.length ? `de ${conPdf.length} que lo pidieron` : undefined} />
        <KpiCard label="Novedades confirmadas" value={filtrados.filter(r => r.novedades && r.boletin === 'confirmado').length} note={`${filtrados.filter(r => r.novedades).length} marcaron la casilla`} />
      </KpiGrid>
      <Section title="Registros" actions={<a className="adm-btn peq" href={`${API}?csv=1${f.campana ? `&campana=${f.campana}` : ''}`}>Descargar CSV</a>}>
        <div className="adm-grid" style={{ ['--min' as string]: '180px', gap: 12, marginBottom: 16 }}>
          <Field label="Buscar"><input className="adm-input" value={f.q} onChange={e => set('q', e.target.value)} placeholder="Nombre, email, teléfono…" /></Field>
          <Field label="Campaña">
            <select className="adm-input" value={f.campana} onChange={e => set('campana', e.target.value)}>
              <option value="">Todas</option>{campanas.map(c => <option key={c.slug} value={c.slug}>{c.tipo ? `${c.tipo}: ${c.nombre}` : c.nombre}</option>)}
            </select>
          </Field>
          <Field label="Medio">
            <select className="adm-input" value={f.medio} onChange={e => set('medio', e.target.value)}>
              <option value="">Todos</option>{medios.map(m => <option key={m}>{m}</option>)}
            </select>
          </Field>
        </div>
        {registros === null ? <p className="adm-muted">Cargando…</p> : (
          <DataTable<Registro> columns={columnas} rows={filtrados} rowKey={r => r.id} onRowClick={setAbierto}
            empty={<EmptyState title={todos.length ? 'Ningún registro con estos filtros' : 'Aún no hay registros'} />} />
        )}
      </Section>
      {archivos.length > 0 && (
        <Section title="PDF que se entrega" subtitle="Se descarga desde el enlace personal de cada email.">
          <div className="adm-stack">{archivos.map(a => <FilaPdf key={a.campana} p={a} nombre={nombreCampana(a.campana)} alTerminar={hecho} />)}</div>
        </Section>
      )}
      {abierto && <Ficha r={abierto} campana={campana(abierto.campana)} onCerrar={() => setAbierto(null)} onHecho={msg => { setAbierto(null); hecho(true, msg) }} />}
    </div>
  )
}
