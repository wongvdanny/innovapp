import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import Seo from '../../components/Seo'
import Pagina, { Casillas } from '../../components/acertijos/Pagina'
import { CONTACT_EMAIL } from '../../lib/constants'
import { track } from '../../lib/track'

export default function Gracias() {
  const { query } = useRouter()
  // Sin datos personales: GTM decide qué etiquetas disparar según el consentimiento
  useEffect(() => { track('captacion_registro', { campana: 'acertijos-s1' }) }, [])
  return (
    <Pagina>
      <Seo title="Revisa tu correo | 101 acertijos" description="Te hemos enviado el solucionario de «101 acertijos»." canonical="/acertijos-s1/gracias" noindex />
      <h1>Revisa tu correo y la carpeta de spam</h1>
      <p className="ac-intro">Te hemos enviado un email con el enlace para descargar las 101 soluciones. Puede tardar un par de minutos.</p>
      <div className="ac-tarjeta">
        <Casillas palabra="SOLUCIÓN" llenas={8} />
        {query.novedades && <p style={{ margin: '0 0 14px' }}><strong>Recibirás un segundo correo</strong> para confirmar que quieres las novedades. Hasta que lo confirmes no te enviaremos ninguna.</p>}
        <p style={{ margin: 0 }}>¿No te llega? <Link href="/acertijos-s1">Comprueba el email y vuelve a pedirlo</Link>, o escríbenos a <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
      </div>
    </Pagina>
  )
}
