import Link from 'next/link'
import Image from 'next/image'
import {
  CalendarX, ClipboardList, Database, FileLock2, FileSignature, History, KeyRound, Link2, Lock,
  MessageSquareOff, PhoneCall, Receipt, ShieldCheck, UserCheck, type LucideIcon,
} from 'lucide-react'
import Seo from '../../components/Seo'
import Nav from '../../components/Nav'
import Footer from '../../components/Footer'
import Faq, { faqJsonLd, type FaqItem } from '../../components/Faq'
import Icono from '../../components/Icono'
import ChatWhatsApp from '../../components/clinicas/ChatWhatsApp'
import Funcionalidades from '../../components/clinicas/Funcionalidades'
import FormularioDemo, { enlaceDemo, enlaceProbarDemo } from '../../components/clinicas/FormularioDemo'
import { CLINICA_ACENTO, CLINICA_ACENTO_TEXTO } from '../../lib/constants'
import { SECTORES_CLINICA } from '../../lib/clinicas-sectores'
import { ACENTO_SOBRE_OSCURO, ESTILOS_CLINICAS, FONDO_HERO, ICONOS_SECTOR, ctaPrincipal, ctaSecundarioOscuro, etiqueta, h2, icono, intro, tarjeta } from '../../components/clinicas/comun'

const PROBLEMAS: [LucideIcon, string, string][] = [
  [PhoneCall, 'El teléfono no para', 'Recepción da, mueve y cancela citas por teléfono mientras hay pacientes esperando en el mostrador.'],
  [CalendarX, 'Pacientes que no se presentan', 'Huecos perdidos porque nadie recordó la cita a tiempo o no había una forma fácil de cancelar.'],
  [ClipboardList, 'Papeles en recepción', 'Fichas de alta y consentimientos en papel que hay que rellenar, revisar y archivar.'],
  [Receipt, 'Presupuestos sin respuesta', 'Se entregan en mano o por email y nadie hace el seguimiento hasta que es tarde.'],
]

const PASOS: [string, string][] = [
  ['Contacto', 'Por WhatsApp, llamada, web o en persona.'],
  ['Motivo de consulta', 'Motivo administrativo para dar la cita adecuada, nunca triaje clínico.'],
  ['Formulario', 'Alta o anamnesis por enlace, con firma en el móvil.'],
  ['Asignación', 'Profesional y sede según servicio, zona, idioma, hueco y carga de trabajo.'],
  ['Cita y recordatorios', 'La cita queda reservada y los recordatorios salen solos.'],
  ['Atención', 'Documentos, fotos e informes en la ficha del paciente.'],
  ['Presupuesto, bono o derivación', 'Presupuesto con firma online, bono de sesiones o derivación.'],
  ['Factura y archivo', 'Factura, cobro y archivo.'],
]

const AGENTE: string[] = [
  'Reserva, mueve y cancela citas reales de tu agenda.',
  'Da de alta pacientes y les envía formularios y presupuestos.',
  'Consulta las próximas citas y el saldo de bonos.',
  'Pasa a recepción lo urgente o lo que no debe resolver.',
  'Solo actúa sobre el paciente del teléfono que escribe; con número oculto no accede a datos.',
  'Avisa de que es una IA.',
]

const SEGURIDAD: [LucideIcon, string][] = [
  [Database, 'Una instalación por centro, con datos que no se comparten con otros clientes.'],
  [Lock, 'Cifrado AES-256-GCM de los datos identificativos y clínicos.'],
  [KeyRound, 'Doble factor y roles con acceso mínimo.'],
  [History, 'Registro de auditoría inalterable, que incluye también las lecturas de datos clínicos.'],
  [FileSignature, 'Consentimientos explícitos y versionados.'],
  [Link2, 'Enlaces públicos de un solo uso.'],
  [UserCheck, 'Agente con datos mínimos.'],
  [MessageSquareOff, 'Opciones de privacidad por sector: motivo oculto en los avisos y sin transcripciones en psicología.'],
  [FileLock2, 'Facturación preparada para Verifactu.'],
  [ShieldCheck, 'Copias de seguridad diarias.'],
]

const LICENCIAS: { nombre: 'Esencial' | 'Pro' | 'Completa'; destacada?: boolean; incluye: string[] }[] = [
  { nombre: 'Esencial', incluye: ['Integración con el agente de IA (WhatsApp y voz)', 'Formularios y consentimientos', 'Agenda', 'Documentos', 'Recordatorios y avisos'] },
  { nombre: 'Pro', destacada: true, incluye: ['Todo lo de Esencial', 'Asignación automática por zona o sede', 'Presupuestos', 'Bonos'] },
  { nombre: 'Completa', incluye: ['Todo lo de Pro', 'Derivaciones', 'Facturación', 'Archivo en la nube', 'Facturas recibidas por correo'] },
]

const CONDICIONES: string[] = [
  'Implantación incluida: plantilla del sector, carga de datos, configuración del agente y de las plantillas de WhatsApp, y formación.',
  'Mantenimiento anual opcional.',
  'Ampliación de licencia sin reinstalar.',
  'Integración con tu programa actual: consúltanos.',
  'Costes de terceros (WhatsApp/Meta, voz, IA, email y nube) con cuentas a nombre del centro.',
]

const FAQ_CLINICAS: FaqItem[] = [
  {
    pregunta: '¿Sustituye a mi programa actual?',
    respuesta: 'Puede hacerlo: agenda, pacientes, formularios, presupuestos, bonos y facturación en un único panel. Si prefieres seguir con el programa que ya usas, también nos integramos con él, con presupuesto aparte.',
  },
  {
    pregunta: '¿Dónde están mis datos?',
    respuesta: 'Cada centro tiene su propia instalación, con datos que no se comparten con otros clientes. Los datos identificativos y clínicos se guardan cifrados y se hacen copias de seguridad diarias.',
  },
  {
    pregunta: '¿El agente puede equivocarse?',
    respuesta: 'El agente solo hace gestiones administrativas: citas, formularios, presupuestos y consultas de bonos. Avisa de que es una IA, no da consejo clínico y pasa a una persona lo dudoso o urgente.',
  },
  {
    pregunta: '¿Qué pasa con Verifactu?',
    respuesta: 'El registro de facturación está preparado según el reglamento. El plazo legal se ha aplazado a octubre de 2028 y el envío a la AEAT se conectará con un proveedor certificado; mientras tanto, exportas la facturación para tu gestoría.',
  },
  {
    // TODO plazo: falta la cifra de días de puesta en marcha (pendiente de confirmar); no inventarla.
    pregunta: '¿Cuánto se tarda en ponerlo en marcha?',
    respuesta: 'La plantilla de tu sector viene precargada y la implantación está incluida: cargamos tus datos, configuramos el agente y las plantillas de WhatsApp y formamos a tu equipo. En la demostración te damos el plazo para tu centro.',
  },
  {
    pregunta: '¿Es una suscripción?',
    respuesta: 'No. Innovapp Clínica se paga una sola vez por licencia, con una instalación por centro. El mantenimiento anual es opcional.',
  },
]

const DESCRIPCION_CLINICAS = 'Agenda, pacientes, formularios, presupuestos, bonos y facturación con un agente de IA que atiende por WhatsApp. Para clínicas dentales, estética, fisioterapia y más.'

export default function Clinicas() {
  const probar = enlaceProbarDemo()
  return (
    <>
      <Seo
        title="Software de gestión para clínicas con agente de IA | Innovapp Clínica"
        description={DESCRIPCION_CLINICAS}
        canonical="/clinicas"
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: 'Innovapp Clínica',
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'Web',
            description: DESCRIPCION_CLINICAS,
            url: 'https://innovapp.es/clinicas',
            image: 'https://innovapp.es/img/clinicas/pacientes.webp',
            inLanguage: 'es',
            publisher: { '@id': 'https://innovapp.es/#organization' },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Inicio', item: 'https://innovapp.es/' },
              { '@type': 'ListItem', position: 2, name: 'Innovapp Clínica', item: 'https://innovapp.es/clinicas' },
            ],
          },
          faqJsonLd(FAQ_CLINICAS),
        ]}
      />
      <Nav />

      <main>
        {/* 1. Hero */}
        <section id="inicio" style={{ background: FONDO_HERO, padding: 'clamp(120px,16vw,150px) 16px clamp(56px,8vw,90px)' }}>
          <div className="cl-hero">
            <div>
              <span style={{ ...etiqueta, color: ACENTO_SOBRE_OSCURO }}>Innovapp Clínica</span>
              <h1 style={{ fontSize: 'clamp(29px,4.6vw,48px)', fontWeight: 800, letterSpacing: -1.2, lineHeight: 1.12, color: 'white', margin: '0 0 18px' }}>
                Tus pacientes piden cita, rellenan sus formularios y firman su consentimiento <span style={{ color: ACENTO_SOBRE_OSCURO }}>sin que recepción coja el teléfono</span>
              </h1>
              <p style={{ fontSize: 'clamp(16px,2vw,18px)', color: 'rgba(255,255,255,.8)', lineHeight: 1.65, margin: '0 0 28px' }}>
                Agenda, pacientes, formularios, presupuestos, bonos y facturación en un único panel, con un agente de IA que atiende por WhatsApp. Para clínicas dentales, estética, fisioterapia, psicología, accidentes de tráfico y consultas.
              </p>
              <div className="cl-ctas">
                <a {...enlaceDemo()} data-cta="clinicas_hero" style={ctaPrincipal}>Solicitar demostración</a>
                <a {...probar} data-cta="clinicas_hero_probar" style={ctaSecundarioOscuro}>
                  Probar la demo
                </a>
              </div>
              <p style={{ fontSize: 14, color: 'rgba(255,255,255,.72)', margin: '18px 0 0' }}>
                Pago único por licencia · Implantación incluida · Una instalación por centro
              </p>
            </div>
            <div style={{ borderRadius: 'var(--radio-md)', overflow: 'hidden', border: '1px solid rgba(255,255,255,.12)', boxShadow: '0 24px 60px rgba(0,0,0,.45)', background: 'white' }}>
              <Image src="/img/clinicas/pacientes.webp" alt="Bandeja de recepción de Innovapp Clínica con las tareas del día" width={1366} height={710} priority
                sizes="(max-width: 960px) 100vw, 560px" style={{ width: '100%', height: 'auto', display: 'block' }} />
            </div>
          </div>
        </section>

        {/* 2. Problema */}
        <section id="problema" style={{ padding: 'var(--seccion-y) 16px', background: 'white' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto', textAlign: 'center' }}>
            <h2 style={h2}>Lo que hoy se come el tiempo de recepción</h2>
            <p style={intro}>Cuatro problemas habituales en cualquier clínica o consulta.</p>
            <div className="cl-grid4" style={{ textAlign: 'left' }}>
              {PROBLEMAS.map(([ic, titulo, texto]) => (
                <div key={titulo} style={{ ...tarjeta, background: 'var(--gris-50)' }}>
                  <div style={icono}><Icono icono={ic} /></div>
                  <h3 style={{ fontSize: 18, fontWeight: 700, color: '#1e1e1e', margin: '0 0 8px' }}>{titulo}</h3>
                  <p style={{ fontSize: 15, color: 'var(--gris-600)', lineHeight: 1.65, margin: 0 }}>{texto}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Cómo funciona */}
        <section id="como-funciona" style={{ padding: 'var(--seccion-y) 16px', background: 'var(--gris-50)' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto' }}>
            <div style={{ textAlign: 'center' }}>
              <h2 style={h2}>Cómo funciona, del primer mensaje a la factura</h2>
              <p style={intro}>El recorrido de un paciente en tu centro, paso a paso.</p>
            </div>
            <ol className="cl-grid4" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {PASOS.map(([titulo, texto], i) => (
                <li key={titulo} style={tarjeta}>
                  <span aria-hidden style={{ width: 36, height: 36, borderRadius: 10, background: CLINICA_ACENTO, color: 'white', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>{i + 1}</span>
                  <h3 style={{ fontSize: 17, fontWeight: 700, color: '#1e1e1e', margin: '0 0 6px' }}>{titulo}</h3>
                  <p style={{ fontSize: 15, color: 'var(--gris-600)', lineHeight: 1.6, margin: 0 }}>{texto}</p>
                </li>
              ))}
            </ol>
            <p style={{ textAlign: 'center', fontSize: 15, fontWeight: 600, color: CLINICA_ACENTO_TEXTO, margin: '24px 0 0' }}>
              Cada paso es opcional y se activa por módulo.
            </p>
          </div>
        </section>

        {/* 4. Agente */}
        <section id="agente" style={{ padding: 'var(--seccion-y) 16px', background: 'white' }}>
          <div className="cl-dos">
            <div style={{ display: 'flex', justifyContent: 'center' }}><ChatWhatsApp /></div>
            <div>
              <span style={etiqueta}>Agente de IA</span>
              <h2 style={h2}>Un agente de IA que atiende el WhatsApp de tu clínica</h2>
              <p style={{ fontSize: 16, color: 'var(--gris-600)', lineHeight: 1.7, margin: '0 0 20px' }}>
                Trabaja sobre tu agenda real, a cualquier hora. También puede atender por teléfono.
              </p>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 12 }}>
                {AGENTE.map(t => (
                  <li key={t} style={{ display: 'flex', gap: 10, fontSize: 16, color: '#1e1e1e', lineHeight: 1.55 }}>
                    <span aria-hidden style={{ color: CLINICA_ACENTO_TEXTO, fontWeight: 800 }}>✓</span>{t}
                  </li>
                ))}
              </ul>
              <p style={{ fontSize: 14, color: 'var(--gris-600)', lineHeight: 1.6, margin: '20px 0 0' }}>
                Nunca da consejo clínico: el motivo de consulta es solo administrativo, para dar la cita adecuada.
              </p>
            </div>
          </div>
        </section>

        {/* 5. Funcionalidades */}
        <section id="funcionalidades" style={{ padding: 'var(--seccion-y) 16px', background: 'var(--gris-50)' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto' }}>
            <div style={{ textAlign: 'center' }}>
              <h2 style={h2}>Todo lo que tu centro necesita, en un único panel</h2>
              <p style={intro}>Diez áreas que se activan por módulo según tu licencia. Capturas con datos ficticios.</p>
            </div>
            <Funcionalidades />
          </div>
        </section>

        {/* 6. Sectores */}
        <section id="sectores" style={{ padding: 'var(--seccion-y) 16px', background: 'white' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto', textAlign: 'center' }}>
            <h2 style={h2}>Para tu especialidad</h2>
            <p style={intro}>El mismo sistema, configurado para tu especialidad desde el primer día, sin desarrollos a medida.</p>
            <div className="cl-grid3" style={{ textAlign: 'left' }}>
              {SECTORES_CLINICA.map(s => (
                <Link key={s.slug} href={`/clinicas/${s.slug}`} className="cl-sector" style={{ ...tarjeta, display: 'flex', flexDirection: 'column', color: 'inherit' }}>
                  <div style={icono}><Icono icono={ICONOS_SECTOR[s.slug]} /></div>
                  <h3 style={{ fontSize: 18, fontWeight: 700, color: '#1e1e1e', margin: '0 0 8px' }}>{s.nombre}</h3>
                  <p style={{ fontSize: 15, color: 'var(--gris-600)', lineHeight: 1.6, margin: '0 0 14px', flex: 1 }}>{s.resumen}</p>
                  <span style={{ fontSize: 15, fontWeight: 700, color: CLINICA_ACENTO_TEXTO }}>Ver {s.nombre.toLowerCase()} →</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 7. Seguridad */}
        <section id="seguridad" style={{ padding: 'var(--seccion-y) 16px', background: '#12181a' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto' }}>
            <div style={{ textAlign: 'center' }}>
              <h2 style={{ ...h2, color: '#eef3f2' }}>Diseñado para el RGPD y la confidencialidad clínica</h2>
              <p style={{ ...intro, color: '#b9c6c4' }}>Seguridad pensada para datos de salud desde el diseño.</p>
            </div>
            <ul className="cl-grid2" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {SEGURIDAD.map(([ic, texto]) => (
                <li key={texto} style={{ display: 'flex', gap: 14, alignItems: 'center', background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.1)', borderRadius: 'var(--radio-md)', padding: '16px 18px' }}>
                  <span style={{ color: ACENTO_SOBRE_OSCURO, display: 'flex', flexShrink: 0 }}><Icono icono={ic} size={22} /></span>
                  <span style={{ fontSize: 15, color: '#dfe7e6', lineHeight: 1.55 }}>{texto}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 8. Licencias */}
        <section id="licencias" style={{ padding: 'var(--seccion-y) 16px', background: 'var(--gris-50)' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto' }}>
            <div style={{ textAlign: 'center' }}>
              <h2 style={h2}>Licencias de pago único</h2>
              <p style={intro}>Sin suscripción: eliges la licencia según los módulos que necesitas y la amplías cuando quieras.</p>
            </div>
            <div className="cl-grid3" style={{ alignItems: 'stretch' }}>
              {LICENCIAS.map(l => (
                <div key={l.nombre} style={{ ...tarjeta, display: 'flex', flexDirection: 'column', position: 'relative', border: l.destacada ? `2px solid ${CLINICA_ACENTO}` : tarjeta.border, boxShadow: l.destacada ? 'var(--sombra-lg)' : 'none' }}>
                  {l.destacada && <span style={{ position: 'absolute', top: -13, left: 24, background: CLINICA_ACENTO_TEXTO, color: 'white', fontSize: 12, fontWeight: 700, padding: '4px 10px', borderRadius: 100 }}>Recomendada</span>}
                  <h3 style={{ fontSize: 22, fontWeight: 800, color: '#1e1e1e', margin: '6px 0 16px' }}>{l.nombre}</h3>
                  <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px', display: 'grid', gap: 10, flex: 1 }}>
                    {l.incluye.map(t => (
                      <li key={t} style={{ display: 'flex', gap: 10, fontSize: 15, color: 'var(--gris-600)', lineHeight: 1.5 }}>
                        <span aria-hidden style={{ color: CLINICA_ACENTO_TEXTO, fontWeight: 800 }}>✓</span>{t}
                      </li>
                    ))}
                  </ul>
                  <a {...enlaceDemo({ licencia: l.nombre })} data-cta={`clinicas_licencia_${l.nombre.toLowerCase()}`}
                    style={l.destacada ? ctaPrincipal : { ...ctaPrincipal, background: 'white', border: '1.5px solid var(--gris-200)' }}>
                    Solicita presupuesto
                  </a>
                </div>
              ))}
            </div>
            <ul style={{ listStyle: 'none', padding: 0, margin: '36px auto 0', maxWidth: 820, display: 'grid', gap: 10 }}>
              {CONDICIONES.map(t => (
                <li key={t} style={{ display: 'flex', gap: 10, fontSize: 15, color: '#1e1e1e', lineHeight: 1.55 }}>
                  <span aria-hidden style={{ color: CLINICA_ACENTO_TEXTO, fontWeight: 800 }}>·</span>{t}
                </li>
              ))}
              <li style={{ display: 'flex', gap: 10, fontSize: 15, color: '#1e1e1e', lineHeight: 1.55 }}>
                <span aria-hidden style={{ color: CLINICA_ACENTO_TEXTO, fontWeight: 800 }}>·</span>
                <span>El agente de IA se contrata en <a href="https://agentes.innovapp.es" target="_blank" rel="noopener noreferrer" style={{ color: CLINICA_ACENTO_TEXTO, fontWeight: 700, textDecoration: 'underline' }}>agentes.innovapp.es</a>.</span>
              </li>
            </ul>
          </div>
        </section>

        {/* 9. FAQ */}
        <div id="faq">
          <Faq items={FAQ_CLINICAS} titulo="Preguntas frecuentes sobre Innovapp Clínica" tema="marca" />
        </div>

        {/* 10. Demo */}
        <section id="demo" style={{ padding: 'var(--seccion-y) 16px', background: 'rgba(15,157,138,.07)', scrollMarginTop: 80 }}>
          <div style={{ maxWidth: 1100, margin: '0 auto' }}>
            <FormularioDemo />
          </div>
        </section>
      </main>

      <Footer />

      <style>{ESTILOS_CLINICAS}</style>
    </>
  )
}
