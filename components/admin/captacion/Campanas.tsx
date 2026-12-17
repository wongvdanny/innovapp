import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Column, DataTable, EmptyState, Field, Modal, Section, Toggle, fecha, useFlash } from '../ui'
import { aSlug } from '../../../lib/captacion/config'

type Campana = { slug: string; nombre: string; tipo: string; activa: boolean; entrega_pdf: boolean; clave: string; created_at: string; registros: number }

const API = '/api/admin/captacion/campanas'
const URL_REGISTRO = 'https://innovapp.es/api/captacion/registro'
const TIPOS = ['Libro', 'Promoción', 'Sorteo', 'Feria o evento', 'Anuncio', 'Folleto', 'Descarga']

const ejemploWeb = (slug: string) => `await fetch('/api/captacion/registro', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    campana: '${slug}',
    nombre, email, telefono,          // email o teléfono, al menos uno
    consentimiento: 'Texto exacto de la casilla de privacidad',
    website,                          // campo trampa oculto: vacío
    // Cualquier otro campo se guarda tal cual:
    'Talla': talla,
  }),
})`
const ejemploServidor = (c: Campana) => `curl -X POST ${URL_REGISTRO} \\
  -H 'Authorization: Bearer ${c.clave}' \\
  -H 'Content-Type: application/json' \\
  -d '{"campana":"${c.slug}","medio":"meta","nombre":"Ana","telefono":"600000000","consentimiento":"Texto que aceptó","Ciudad":"Gijón"}'`

const bloque: React.CSSProperties = { margin: 0, padding: 12, borderRadius: 10, background: '#111', color: '#e7e7e7', fontSize: 12, lineHeight: 1.6, overflowX: 'auto', whiteSpace: 'pre' }

function Codigo({ titulo, ayuda, texto }: { titulo: string; ayuda: string; texto: string }) {
  const [copiado, setCopiado] = useState(false)
  const copiar = async () => { try { await navigator.clipboard.writeText(texto); setCopiado(true); setTimeout(() => setCopiado(false), 2000) } catch { /* sin portapapeles */ } }
  return (
    <div>
      <div className="adm-fila" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
        <div><div className="adm-fuerte">{titulo}</div><div className="adm-muted adm-peq">{ayuda}</div></div>
        <Button small onClick={copiar}>{copiado ? 'Copiado' : 'Copiar'}</Button>
      </div>
      <pre style={bloque}>{texto}</pre>
    </div>
  )
}

function Editor({ c, onCerrar, onHecho }: { c: Campana | null; onCerrar: () => void; onHecho: (msg: string) => void }) {
  const [f, setF] = useState({ nombre: c?.nombre ?? '', slug: c?.slug ?? '', tipo: c?.tipo ?? '', activa: c?.activa ?? true, entrega_pdf: c?.entrega_pdf ?? false })
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF(x => ({ ...x, [k]: v }))
  const llamar = async (url: string, method: string, body: unknown, msg: string) => {
    setOcupado(true); setError('')
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
    const d = await res.json().catch(() => ({}))
    setOcupado(false)
    if (res.ok) onHecho(msg); else setError(d.error || `Error ${res.status}`)
  }
  return (
    <Modal title={c ? c.nombre : 'Nueva campaña'} onClose={onCerrar} width={720}>
      <div className="adm-stack" style={{ gap: 16 }}>
        <div className="adm-grid" style={{ ['--min' as string]: '200px', gap: 12 }}>
          <Field label="Nombre"><input className="adm-input" value={f.nombre} maxLength={120} onChange={e => set('nombre', e.target.value)} /></Field>
          <Field label="Tipo" help="Escribe el que quieras">
            <input className="adm-input" list="cap-tipos" value={f.tipo} maxLength={60} onChange={e => set('tipo', e.target.value)} />
            <datalist id="cap-tipos">{TIPOS.map(t => <option key={t} value={t} />)}</datalist>
          </Field>
          <Field label="Identificador" help={c ? 'No se puede cambiar: lo usan tus formularios' : 'Es el valor «campana» de tus formularios'}>
            <input className="adm-input" disabled={!!c} value={f.slug} placeholder={aSlug(f.nombre)} onChange={e => set('slug', e.target.value)} />
          </Field>
        </div>
        <Toggle value={f.entrega_pdf} onChange={v => set('entrega_pdf', v)} label="Entrega un PDF" help="Al registrarse, la persona recibe un email con el enlace. El PDF se sube en la pestaña Registros." />
        {c && <Toggle value={f.activa} onChange={v => set('activa', v)} label="Abierta" help="Cerrada no admite registros nuevos. Los que ya tiene se conservan." />}
        {c && <>
          <Codigo titulo="Desde un formulario de innovapp.es" ayuda="Sin clave. Límite de 5 envíos por IP cada 10 minutos." texto={ejemploWeb(c.slug)} />
          <Codigo titulo="Desde otra web, Make o Zapier" ayuda="Siempre desde el servidor: la clave no puede ir en el código de una página." texto={ejemploServidor(c)} />
        </>}
        {error && <p className="adm-err" style={{ margin: 0 }}>{error}</p>}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          {c && <>
            <Button variant="peligro" disabled={ocupado} style={{ marginRight: 'auto' }}
              onClick={() => window.confirm(`¿Borrar la campaña «${c.nombre}»?`) && llamar(`${API}?slug=${c.slug}`, 'DELETE', null, 'Campaña borrada')}>Borrar</Button>
            <Button disabled={ocupado}
              onClick={() => window.confirm('La clave actual dejará de funcionar en las webs que la usen. ¿Cambiarla?') && llamar(API, 'PUT', { ...f, nuevaClave: true }, 'Clave cambiada')}>Cambiar clave</Button>
          </>}
          <Button variant="primario" disabled={ocupado} onClick={() => llamar(API, c ? 'PUT' : 'POST', f, c ? 'Campaña guardada' : 'Campaña creada. Ábrela para copiar el código del formulario.')}>{c ? 'Guardar' : 'Crear campaña'}</Button>
        </div>
      </div>
    </Modal>
  )
}

/** Pestaña «Campañas» de /admin/captacion: crear promociones y obtener el código para enviar registros. */
export default function Campanas() {
  const [lista, setLista] = useState<Campana[] | null>(null)
  const [abierta, setAbierta] = useState<Campana | 'nueva' | null>(null)
  const { show, Flash } = useFlash()
  const cargar = useCallback(async () => {
    const res = await fetch(API)
    if (res.ok) setLista(await res.json()); else show(false, `No se han podido cargar las campañas (${res.status})`)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { cargar() }, [cargar])

  const columnas: Column<Campana>[] = [
    { key: 'n', header: 'Campaña', render: c => <><div className="adm-fuerte">{c.nombre}</div><div className="adm-muted adm-peq">{c.slug}</div></> },
    { key: 't', header: 'Tipo', render: c => c.tipo || <span className="adm-muted">—</span> },
    { key: 'r', header: 'Registros', num: true, render: c => c.slug === 'webgratis-2026' ? <span className="adm-muted">En su pestaña</span> : c.registros },
    { key: 'p', header: 'PDF', render: c => c.entrega_pdf ? 'Sí' : <span className="adm-muted">No</span> },
    { key: 'e', header: 'Estado', render: c => <Badge tone={c.activa ? 'ok' : 'neutro'}>{c.activa ? 'Abierta' : 'Cerrada'}</Badge> },
    { key: 'f', header: 'Creada', render: c => fecha(c.created_at) },
  ]
  return (
    <div className="adm-stack">
      <Flash />
      <Section title="Campañas" subtitle="Pulsa una para editarla o copiar el código de su formulario."
        actions={<Button small variant="primario" onClick={() => setAbierta('nueva')}>Nueva campaña</Button>}>
        {lista === null ? <p className="adm-muted">Cargando…</p> : (
          <DataTable<Campana> columns={columnas} rows={lista} rowKey={c => c.slug} onRowClick={setAbierta} empty={<EmptyState title="Aún no hay campañas" />} />
        )}
      </Section>
      {abierta && <Editor c={abierta === 'nueva' ? null : abierta} onCerrar={() => setAbierta(null)} onHecho={msg => { setAbierta(null); show(true, msg); cargar() }} />}
    </div>
  )
}
