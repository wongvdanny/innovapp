import { useState } from 'react'
import Image from 'next/image'
import {
  Bot, BellRing, CalendarDays, Camera, FileSignature, FileText, ImageIcon, Receipt, SlidersHorizontal, Ticket, Users,
  type LucideIcon,
} from 'lucide-react'
import Icono from '../Icono'
import { CLINICA_ACENTO_TEXTO } from '../../lib/constants'

// Funcionalidades de Innovapp Clínica: pestañas en escritorio y acordeón en móvil. Capturas en
// public/img/clinicas/ (datos ficticios); null = aún sin captura (se pinta un marcador).
type Area = {
  id: string
  titulo: string
  icono: LucideIcon
  puntos: string[]
  enlace?: [string, string]
  img: { src: string; width: number; height: number; alt: string } | null
}

const AREAS: Area[] = [
  {
    id: 'pacientes', titulo: 'Pacientes y casos', icono: Users,
    puntos: [
      'Ficha del paciente cifrada, con búsqueda sin descifrar los datos.',
      'Aviso de posibles duplicados al dar de alta.',
      'Casos con su nº de referencia externa (siniestro, mutua, aseguradora).',
      'Bandeja única de recepción: tareas, citas por resolver y formularios por vincular.',
    ],
    img: { src: '/img/clinicas/pacientes.webp', width: 1366, height: 710, alt: 'Bandeja de tareas de recepción en Innovapp Clínica, con llamadas pendientes, prioridad y caso de cada paciente' },
  },
  {
    id: 'agenda', titulo: 'Agenda y asignación', icono: CalendarDays,
    puntos: [
      'Por profesional, sede o recurso: sala, sillón o cabina.',
      'Arrastra para mover citas, también en tablet.',
      'Imposible la doble reserva, con margen de limpieza entre citas.',
      'Asignación automática por reglas: servicio, zona, idioma, hueco y carga de trabajo.',
    ],
    img: { src: '/img/clinicas/agenda.webp', width: 1280, height: 900, alt: 'Detalle de una cita en la agenda de Innovapp Clínica con paciente, profesional, sede y enlace de videollamada' },
  },
  {
    id: 'formularios', titulo: 'Formularios y consentimientos', icono: FileSignature,
    puntos: [
      'Editor visual para formularios de alta y anamnesis.',
      'Enlace de un solo uso, con caducidad.',
      'Firma con el dedo desde el móvil.',
      'Consentimientos nunca premarcados y versionados.',
    ],
    img: null,
  },
  {
    id: 'avisos', titulo: 'Avisos y automatizaciones', icono: BellRing,
    puntos: [
      'Recordatorios 24 h y 2 h antes de la cita.',
      'Revisión periódica y petición de reseña.',
      'Respeta la franja horaria del centro.',
      'Nunca avisa de una cita cancelada.',
    ],
    img: { src: '/img/clinicas/avisos.webp', width: 1280, height: 900, alt: 'Lista de automatizaciones de Innovapp Clínica: avisos de cambio de cita, recordatorios, bonos y reseñas' },
  },
  {
    id: 'presupuestos', titulo: 'Presupuestos', icono: FileText,
    puntos: [
      'PDF con la marca del centro, con versiones y plantillas.',
      'El paciente lo acepta con su firma desde el móvil.',
      'Facturación por plazos o conversión en bono.',
    ],
    img: { src: '/img/clinicas/presupuestos.webp', width: 1366, height: 900, alt: 'Presupuesto de fisioterapia que el paciente abre por enlace para aceptarlo y firmarlo' },
  },
  {
    id: 'bonos', titulo: 'Bonos de sesiones', icono: Ticket,
    puntos: [
      'La sesión se descuenta sola al realizar la cita.',
      'Aviso al paciente cuando le quedan pocas sesiones.',
      'Fecha de caducidad de cada bono.',
    ],
    img: { src: '/img/clinicas/bonos.webp', width: 1366, height: 842, alt: 'Bono de 10 sesiones de fisioterapia en la ficha de una paciente, con las sesiones restantes y la caducidad' },
  },
  {
    id: 'facturacion', titulo: 'Facturación', icono: Receipt,
    puntos: [
      'Facturas ordinarias, simplificadas y rectificativas.',
      'Cierre mensual por aseguradora o mutua.',
      'IVA, exenciones e IRPF; Bizum y cobros parciales.',
      'Registro encadenado preparado para Verifactu y exportación para la gestoría.',
    ],
    img: { src: '/img/clinicas/facturacion.webp', width: 1366, height: 900, alt: 'Libro de IVA de Innovapp Clínica con facturas emitidas y recibidas y exportación a Excel y CSV' },
  },
  {
    id: 'documentos', titulo: 'Documentos, fotos, informes y derivaciones', icono: Camera,
    puntos: [
      'Fotos de antes y después, comparadas lado a lado.',
      'Informes en PDF con el nº de colegiado del profesional.',
      'Derivaciones a otros profesionales o centros, con su seguimiento.',
    ],
    img: { src: '/img/clinicas/fotos.webp', width: 1024, height: 520, alt: 'Comparación de fotos de antes y después en el caso de un paciente' },
  },
  {
    id: 'adaptacion', titulo: 'Adaptación al centro y equipo', icono: SlidersHorizontal,
    puntos: [
      'Asistente de alta con la plantilla de tu sector.',
      'Vocabulario propio, logo y color del centro.',
      'Roles con acceso mínimo: facturación no ve datos clínicos.',
      'Doble factor en el acceso.',
    ],
    img: { src: '/img/clinicas/adaptacion.webp', width: 1280, height: 900, alt: 'Asistente de Innovapp Clínica para configurar el centro según su sector: dental, estética, fisioterapia, psicología, tráfico o general' },
  },
  {
    id: 'agente-ia', titulo: 'Agente de IA (opcional)', icono: Bot,
    puntos: [
      'Atiende por WhatsApp y reserva, mueve o cancela citas reales.',
      'Envía formularios y presupuestos al paciente.',
      'Avisa de que es una IA, no da consejo clínico y pasa a recepción lo urgente.',
    ],
    enlace: ['#agente', 'Ver cómo trabaja el agente'],
    img: { src: '/img/clinicas/agente.webp', width: 1110, height: 400, alt: 'Configuración del agente de IA en Innovapp Clínica: tono, idioma y transcripciones desactivadas por defecto' },
  },
]

function Captura({ area }: { area: Area }) {
  return (
    <div style={{ borderRadius: 'var(--radio-md)', overflow: 'hidden', background: 'white', border: '1px solid var(--gris-200)', boxShadow: 'var(--sombra-md)' }}>
      <div aria-hidden style={{ display: 'flex', alignItems: 'center', gap: 6, height: 26, padding: '0 12px', background: 'var(--gris-100)', borderBottom: '1px solid var(--gris-200)' }}>
        {['#ff5f57', '#febc2e', '#28c840'].map(c => <span key={c} style={{ width: 9, height: 9, borderRadius: '50%', background: c }} />)}
      </div>
      {area.img ? (
        <Image src={area.img.src} alt={area.img.alt} width={area.img.width} height={area.img.height}
          sizes="(max-width: 960px) 100vw, 640px" style={{ width: '100%', height: 'auto', display: 'block' }} />
      ) : (
        // TODO captura: falta una captura de Formularios con datos (el editor o un formulario firmado)
        <div style={{ aspectRatio: '16 / 10', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, background: 'rgba(15,157,138,.06)', color: CLINICA_ACENTO_TEXTO }}>
          <Icono icono={ImageIcon} size={36} />
          <span style={{ fontSize: 14, fontWeight: 600 }}>{area.titulo}</span>
        </div>
      )}
    </div>
  )
}

function Detalle({ area }: { area: Area }) {
  return (
    <>
      <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 16px', display: 'grid', gap: 10 }}>
        {area.puntos.map(p => (
          <li key={p} style={{ display: 'flex', gap: 10, fontSize: 15, color: 'var(--gris-600)', lineHeight: 1.6 }}>
            <span aria-hidden style={{ color: CLINICA_ACENTO_TEXTO, fontWeight: 800 }}>✓</span>{p}
          </li>
        ))}
      </ul>
      {area.enlace && <a href={area.enlace[0]} style={{ display: 'inline-block', fontSize: 15, fontWeight: 700, color: CLINICA_ACENTO_TEXTO, marginBottom: 16 }}>{area.enlace[1]} →</a>}
    </>
  )
}

export default function Funcionalidades() {
  const [activa, setActiva] = useState(AREAS[0].id)
  const area = AREAS.find(a => a.id === activa) ?? AREAS[0]

  return (
    <>
      {/* Escritorio: pestañas */}
      <div className="cl-tabs">
        <div role="tablist" aria-label="Áreas de Innovapp Clínica" aria-orientation="vertical" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {AREAS.map(a => {
            const sel = a.id === activa
            return (
              <button key={a.id} type="button" role="tab" id={`tab-${a.id}`} aria-selected={sel} aria-controls="panel-funcionalidad"
                onClick={() => setActiva(a.id)}
                style={{ display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left', padding: '11px 14px', borderRadius: 10, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 15, fontWeight: 700, background: sel ? 'white' : 'transparent', color: sel ? CLINICA_ACENTO_TEXTO : 'var(--gris-600)', boxShadow: sel ? 'var(--sombra-sm, 0 1px 3px rgba(0,0,0,.08))' : 'none' }}>
                <Icono icono={a.icono} size={18} />{a.titulo}
              </button>
            )
          })}
        </div>
        <div role="tabpanel" id="panel-funcionalidad" aria-labelledby={`tab-${area.id}`}>
          <h3 style={{ fontSize: 22, fontWeight: 800, color: '#1e1e1e', margin: '4px 0 14px' }}>{area.titulo}</h3>
          <Detalle area={area} />
          <Captura area={area} />
        </div>
      </div>

      {/* Móvil y tablet: acordeón */}
      <div className="cl-acordeon">
        {AREAS.map((a, i) => (
          <details key={a.id} open={i === 0} style={{ background: 'white', border: '1px solid var(--gris-200)', borderRadius: 14, padding: '14px 16px' }}>
            <summary style={{ cursor: 'pointer', listStyle: 'none', display: 'flex', alignItems: 'center', gap: 10, fontSize: 16, fontWeight: 700, color: '#1e1e1e' }}>
              <span style={{ color: CLINICA_ACENTO_TEXTO, display: 'flex' }}><Icono icono={a.icono} size={20} /></span>
              <span style={{ flex: 1 }}>{a.titulo}</span>
              <span aria-hidden style={{ color: CLINICA_ACENTO_TEXTO }}>+</span>
            </summary>
            <div style={{ marginTop: 14 }}>
              <Detalle area={a} />
              <Captura area={a} />
            </div>
          </details>
        ))}
      </div>

      <style>{`
        .cl-tabs { display: none; }
        .cl-acordeon { display: grid; gap: 10px; }
        @media (min-width: 960px) {
          .cl-tabs { display: grid; grid-template-columns: 300px minmax(0,1fr); gap: 36px; align-items: start; }
          .cl-acordeon { display: none; }
        }
      `}</style>
    </>
  )
}
