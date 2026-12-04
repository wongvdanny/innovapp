import { Check, CheckCheck, FileText } from 'lucide-react'
import Icono from '../Icono'

// Maqueta estática (HTML/CSS) de una conversación de WhatsApp con el agente de una clínica
// ficticia: pide cita, elige uno de los dos huecos, recibe el formulario y el recordatorio.

type Msg =
  | { de: 'paciente' | 'agente'; texto: string; hora: string }
  | { de: 'formulario'; hora: string }
  | { de: 'separador'; texto: string }
  | { de: 'recordatorio'; texto: string; hora: string }

const MENSAJES: Msg[] = [
  { de: 'paciente', texto: 'Hola, quería pedir cita para una limpieza', hora: '18:02' },
  { de: 'agente', texto: 'Hola, soy el asistente virtual de Clínica Demo (soy una IA). Tengo estos huecos para limpieza:\n• Martes a las 10:30\n• Miércoles a las 17:00\n¿Cuál te viene mejor?', hora: '18:02' },
  { de: 'paciente', texto: 'El martes a las 10:30', hora: '18:03' },
  { de: 'agente', texto: 'Hecho: tu cita es el martes a las 10:30. Antes de venir, rellena tu ficha y firma desde el móvil:', hora: '18:03' },
  { de: 'formulario', hora: '18:03' },
  { de: 'separador', texto: 'Lunes' },
  { de: 'recordatorio', texto: 'Recordatorio: mañana a las 10:30 tienes tu cita en Clínica Demo.', hora: '10:30' },
]

const burbuja = (propia: boolean): React.CSSProperties => ({
  alignSelf: propia ? 'flex-end' : 'flex-start',
  maxWidth: '84%',
  background: propia ? '#d9fdd3' : 'white',
  color: '#111b21',
  padding: '7px 10px 5px',
  borderRadius: propia ? '10px 2px 10px 10px' : '2px 10px 10px 10px',
  fontSize: 14,
  lineHeight: 1.4,
  boxShadow: '0 1px 0.5px rgba(11,20,26,.13)',
  whiteSpace: 'pre-line',
})

function Hora({ hora, leido }: { hora: string; leido?: boolean }) {
  return (
    <span style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 3, fontSize: 11, color: '#667781', marginTop: 2 }}>
      {hora}{leido !== undefined && <span style={{ color: '#53bdeb', display: 'flex' }}><Icono icono={leido ? CheckCheck : Check} size={14} /></span>}
    </span>
  )
}

export default function ChatWhatsApp() {
  return (
    <figure aria-label="Ejemplo de conversación de WhatsApp entre un paciente y el agente de IA de una clínica" style={{ margin: 0, width: '100%', maxWidth: 380, borderRadius: 24, overflow: 'hidden', border: '8px solid #1e1e1e', boxShadow: 'var(--sombra-lg)', background: '#efeae2' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: '#075e54', color: 'white' }}>
        <span aria-hidden style={{ width: 34, height: 34, borderRadius: '50%', background: '#0F9D8A', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 14 }}>CD</span>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700 }}>Clínica Demo</div>
          <div style={{ fontSize: 12, opacity: 0.85 }}>Asistente con IA</div>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '14px 12px 16px' }}>
        {MENSAJES.map((m, i) => {
          if (m.de === 'separador') {
            return <span key={i} style={{ alignSelf: 'center', margin: '6px 0', padding: '4px 10px', borderRadius: 8, background: 'white', fontSize: 12, color: '#54656f', boxShadow: '0 1px 0.5px rgba(11,20,26,.13)' }}>{m.texto}</span>
          }
          if (m.de === 'formulario') {
            return (
              <div key={i} style={{ ...burbuja(false), padding: 6 }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', background: '#f0f2f5', borderRadius: 8, padding: '10px 12px', borderLeft: '4px solid #0F9D8A' }}>
                  <span style={{ color: '#0b7a6b', display: 'flex' }}><Icono icono={FileText} size={22} /></span>
                  <span>
                    <strong style={{ display: 'block', fontSize: 13 }}>Formulario de alta y consentimiento</strong>
                    <span style={{ fontSize: 12, color: '#667781' }}>Enlace personal · un solo uso</span>
                  </span>
                </div>
                <Hora hora={m.hora} />
              </div>
            )
          }
          if (m.de === 'recordatorio') {
            return (
              <div key={i} style={{ alignSelf: 'flex-start', maxWidth: '84%', display: 'flex', flexDirection: 'column', gap: 2 }}>
                <div style={{ ...burbuja(false), maxWidth: 'none', borderRadius: '2px 10px 0 0' }}>
                  {m.texto}
                  <Hora hora={m.hora} />
                </div>
                {['Confirmar', 'Cancelar'].map(b => (
                  <span key={b} style={{ background: 'white', textAlign: 'center', padding: '8px 10px', fontSize: 14, fontWeight: 600, color: '#00a5f4', borderRadius: b === 'Cancelar' ? '0 0 10px 10px' : 0, boxShadow: '0 1px 0.5px rgba(11,20,26,.13)' }}>{b}</span>
                ))}
              </div>
            )
          }
          const propia = m.de === 'paciente'
          return (
            <div key={i} style={burbuja(propia)}>
              {m.texto}
              <Hora hora={m.hora} leido={propia ? true : undefined} />
            </div>
          )
        })}
      </div>
    </figure>
  )
}
