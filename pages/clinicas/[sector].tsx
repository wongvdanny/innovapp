import type { GetStaticPaths, GetStaticProps } from 'next'
import Link from 'next/link'
import Seo from '../../components/Seo'
import Nav from '../../components/Nav'
import Footer from '../../components/Footer'
import Icono from '../../components/Icono'
import FormularioDemo, { enlaceDemo, enlaceProbarDemo } from '../../components/clinicas/FormularioDemo'
import {
  Check, ESTILOS_CLINICAS, FONDO_HERO, ICONOS_SECTOR, ctaPrincipal, ctaSecundarioOscuro, etiqueta, h2, icono, intro, tarjeta,
} from '../../components/clinicas/comun'
import { CLINICA_ACENTO, CLINICA_ACENTO_TEXTO } from '../../lib/constants'
import { SECTORES_CLINICA, sectorPorSlug, type SectorClinica } from '../../lib/clinicas-sectores'

const COMO_FUNCIONA: [string, string][] = [
  ['El paciente pide cita', 'Por WhatsApp, teléfono, la web o en persona. Con el agente de IA opcional, se le ofrecen huecos reales a cualquier hora.'],
  ['Formulario antes de la cita', 'Alta, anamnesis y consentimiento por enlace, con firma en el móvil.'],
  ['Cita y recordatorios', 'Profesional y sede asignados, y recordatorios automáticos con confirmar o cancelar.'],
  ['Presupuesto, bono y factura', 'Todo queda en la ficha del paciente y en un único panel.'],
]

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: SECTORES_CLINICA.map(s => ({ params: { sector: s.slug } })),
  fallback: false,
})

export const getStaticProps: GetStaticProps<{ sector: SectorClinica }> = async ({ params }) => {
  const sector = sectorPorSlug(String(params?.sector ?? ''))
  return sector ? { props: { sector } } : { notFound: true }
}

export default function SectorClinicaPage({ sector: s }: { sector: SectorClinica }) {
  const probar = enlaceProbarDemo()
  const otros = SECTORES_CLINICA.filter(o => o.slug !== s.slug)
  return (
    <>
      <Seo
        title={s.seoTitle}
        description={s.seoDescription}
        canonical={`/clinicas/${s.slug}`}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Inicio', item: 'https://innovapp.es/' },
            { '@type': 'ListItem', position: 2, name: 'Innovapp Clínica', item: 'https://innovapp.es/clinicas' },
            { '@type': 'ListItem', position: 3, name: s.nombre, item: `https://innovapp.es/clinicas/${s.slug}` },
          ],
        }}
      />
      <Nav />

      <main>
        {/* Hero */}
        <section style={{ background: FONDO_HERO, padding: 'clamp(120px,16vw,150px) 16px clamp(56px,8vw,80px)' }}>
          <div style={{ maxWidth: 860, margin: '0 auto' }}>
            <nav aria-label="Ruta de navegación" style={{ fontSize: 14, color: 'rgba(255,255,255,.7)', marginBottom: 18 }}>
              <Link href="/" style={{ color: 'rgba(255,255,255,.7)' }}>Inicio</Link> ›{' '}
              <Link href="/clinicas" style={{ color: 'rgba(255,255,255,.7)' }}>Innovapp Clínica</Link> ›{' '}
              <span aria-current="page" style={{ color: 'white' }}>{s.nombre}</span>
            </nav>
            <h1 style={{ fontSize: 'clamp(29px,5vw,48px)', fontWeight: 800, letterSpacing: -1.2, lineHeight: 1.12, color: 'white', margin: '0 0 18px' }}>
              {s.h1}
            </h1>
            <p style={{ fontSize: 'clamp(16px,2vw,18px)', color: 'rgba(255,255,255,.8)', lineHeight: 1.65, margin: '0 0 28px' }}>{s.intro}</p>
            <div className="cl-ctas">
              <a {...enlaceDemo()} data-cta={`clinicas_${s.slug}_hero`} style={ctaPrincipal}>Solicitar demostración</a>
              <a {...probar} data-cta={`clinicas_${s.slug}_probar`} style={ctaSecundarioOscuro}>Probar la demo</a>
            </div>
            <p style={{ fontSize: 14, color: 'rgba(255,255,255,.72)', margin: '18px 0 0' }}>
              Pago único por licencia · Preparado para Verifactu · Implantación incluida
            </p>
          </div>
        </section>

        {/* Motivos y flujo */}
        <section style={{ padding: 'var(--seccion-y) 16px', background: 'white' }}>
          <div className="cl-dos" style={{ alignItems: 'start' }}>
            <div>
              <span style={etiqueta}>Motivos de consulta</span>
              <h2 style={h2}>Los motivos de tu consulta, ya configurados</h2>
              <p style={{ fontSize: 16, color: 'var(--gris-600)', lineHeight: 1.7, margin: '0 0 20px' }}>
                El motivo se pide solo para dar la cita adecuada: es una gestión administrativa, nunca un triaje clínico.
              </p>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {s.motivos.map(m => (
                  <li key={m} style={{ padding: '9px 16px', borderRadius: 100, background: 'rgba(15,157,138,.1)', color: CLINICA_ACENTO_TEXTO, fontSize: 15, fontWeight: 700 }}>{m}</li>
                ))}
              </ul>
            </div>
            <div>
              <span style={etiqueta}>Flujo típico</span>
              <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 12 }}>
                {s.flujo.map((paso, i) => (
                  <li key={paso} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                    <span aria-hidden style={{ width: 32, height: 32, borderRadius: 9, background: CLINICA_ACENTO, color: 'white', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{i + 1}</span>
                    <span style={{ fontSize: 16, color: '#1e1e1e', lineHeight: 1.55, paddingTop: 4 }}>{paso}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Destacados del sector */}
        <section style={{ padding: 'var(--seccion-y) 16px', background: 'var(--gris-50)' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto', textAlign: 'center' }}>
            <h2 style={h2}>Pensado para {s.nombre.toLowerCase()}</h2>
            <p style={intro}>El mismo sistema, configurado para tu especialidad desde el primer día, sin desarrollos a medida.</p>
            <div className="cl-grid3" style={{ textAlign: 'left' }}>
              {s.destacados.map(d => (
                <div key={d.titulo} style={tarjeta}>
                  <div style={icono}><Icono icono={ICONOS_SECTOR[s.slug]} /></div>
                  <h3 style={{ fontSize: 18, fontWeight: 700, color: '#1e1e1e', margin: '0 0 8px' }}>{d.titulo}</h3>
                  <p style={{ fontSize: 15, color: 'var(--gris-600)', lineHeight: 1.6, margin: 0 }}>{d.texto}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Cómo funciona (corto) */}
        <section style={{ padding: 'var(--seccion-y) 16px', background: 'white' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto' }}>
            <h2 style={{ ...h2, textAlign: 'center' }}>Cómo funciona</h2>
            <ol className="cl-grid4" style={{ listStyle: 'none', margin: '24px 0 0', padding: 0 }}>
              {COMO_FUNCIONA.map(([titulo, texto], i) => (
                <li key={titulo} style={{ ...tarjeta, background: 'var(--gris-50)' }}>
                  <span aria-hidden style={{ fontSize: 14, fontWeight: 800, color: CLINICA_ACENTO_TEXTO }}>Paso {i + 1}</span>
                  <h3 style={{ fontSize: 17, fontWeight: 700, color: '#1e1e1e', margin: '6px 0 6px' }}>{titulo}</h3>
                  <p style={{ fontSize: 15, color: 'var(--gris-600)', lineHeight: 1.6, margin: 0 }}>{texto}</p>
                </li>
              ))}
            </ol>
            <ul style={{ listStyle: 'none', padding: 0, margin: '28px auto 0', maxWidth: 720, display: 'grid', gap: 8 }}>
              <Check>Diseñado para el RGPD: datos cifrados, doble factor, roles y registro de auditoría.</Check>
              <Check>Si activas el agente de IA, avisa de que es una IA, no da consejo clínico y pasa a recepción lo urgente.</Check>
            </ul>
            <p style={{ textAlign: 'center', margin: '24px 0 0' }}>
              <Link href="/clinicas#como-funciona" style={{ fontSize: 15, fontWeight: 700, color: CLINICA_ACENTO_TEXTO }}>Ver todas las funciones de Innovapp Clínica →</Link>
            </p>
          </div>
        </section>

        {/* Demo */}
        <section id="demo" style={{ padding: 'var(--seccion-y) 16px', background: 'rgba(15,157,138,.07)', scrollMarginTop: 80 }}>
          <div style={{ maxWidth: 1100, margin: '0 auto' }}>
            <FormularioDemo key={s.slug} sectorInicial={s.nombre} />
          </div>
        </section>

        {/* Otros sectores */}
        <section style={{ padding: 'clamp(48px,8vw,72px) 16px', background: 'white' }}>
          <div style={{ maxWidth: 1000, margin: '0 auto', textAlign: 'center' }}>
            <h2 style={{ ...h2, fontSize: 'clamp(20px,3vw,28px)' }}>Otras especialidades</h2>
            <ul style={{ listStyle: 'none', margin: '18px 0 24px', padding: 0, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
              {otros.map(o => (
                <li key={o.slug}>
                  <Link href={`/clinicas/${o.slug}`} className="cl-sector" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 100, border: '1px solid var(--gris-200)', background: 'var(--gris-50)', fontSize: 15, fontWeight: 600, color: '#1e1e1e' }}>
                    <span style={{ color: CLINICA_ACENTO_TEXTO, display: 'flex' }}><Icono icono={ICONOS_SECTOR[o.slug]} size={18} /></span>{o.nombre}
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/clinicas" style={{ fontSize: 16, fontWeight: 700, color: CLINICA_ACENTO_TEXTO }}>← Volver a Innovapp Clínica</Link>
          </div>
        </section>
      </main>

      <Footer />
      <style>{ESTILOS_CLINICAS}</style>
    </>
  )
}
