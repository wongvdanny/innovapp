import type { ReactNode } from 'react'
import Link from 'next/link'
import { Fredoka, Nunito } from 'next/font/google'
import LegalIdentity from '../LegalIdentity'

// Marco de las páginas del libro «101 acertijos»: colores y letra del libro, sin el menú de la web
// (casi todo el mundo llega con el móvil desde el QR y solo viene a por las soluciones).
const fredoka = Fredoka({ subsets: ['latin'], weight: ['500', '600'], display: 'swap' })
const nunito = Nunito({ subsets: ['latin'], weight: ['400', '600', '700'], display: 'swap' })

const LEGALES = [['Aviso legal', '/aviso-legal'], ['Privacidad', '/privacidad'], ['Cookies', '/cookies']]

/** Casillas de respuesta como las del libro; `llenas` indica cuántas letras se ven. */
export function Casillas({ palabra, llenas }: { palabra: string; llenas: number }) {
  return (
    <div className="ac-casillas" aria-hidden="true">
      {palabra.split('').map((l, i) => <span key={i} className={i < llenas ? 'llena' : ''}>{i < llenas ? l : ''}</span>)}
    </div>
  )
}

export default function Pagina({ children }: { children: ReactNode }) {
  return (
    <div className={`ac ${nunito.className}`}>
      <main>{children}</main>
      <footer>
        <nav aria-label="Páginas legales">{LEGALES.map(([t, h]) => <Link key={h} href={h}>{t}</Link>)}</nav>
        <LegalIdentity tono="oscuro" />
      </footer>
      <style jsx global>{`
        .ac { --noche: #14203f; --coral: #ff6f61; --amarillo: #ffd447; --turquesa: #2ec4b6; --titulos: ${fredoka.style.fontFamily};
          min-height: 100vh; display: flex; flex-direction: column; background: var(--noche); color: #fff; font-size: 17px; line-height: 1.55; }
        .ac main { flex: 1; width: 100%; max-width: 520px; margin: 0 auto; padding: 32px 18px 40px; }
        .ac h1 { font-family: var(--titulos); font-weight: 600; font-size: clamp(32px, 9vw, 44px); line-height: 1.08; margin: 0 0 14px; text-wrap: balance; }
        .ac .ac-intro { margin: 0 0 24px; color: #d5dbeb; }
        .ac .ac-tarjeta { background: #fff; color: var(--noche); border-radius: 22px; padding: 22px 18px; }
        .ac a { text-decoration: underline; text-underline-offset: 3px; color: inherit; }
        .ac .ac-casillas { display: flex; gap: 6px; margin: 0 0 22px; }
        .ac .ac-casillas span { flex: 1; max-width: 52px; aspect-ratio: 1; display: grid; place-items: center; border: 2px solid var(--noche); border-radius: 9px;
          font-family: var(--titulos); font-weight: 600; font-size: clamp(18px, 6vw, 26px); line-height: 1; min-width: 0; min-height: 0; transition: background .2s; }
        .ac .ac-casillas .llena:nth-child(3n+1) { background: var(--amarillo); }
        .ac .ac-casillas .llena:nth-child(3n+2) { background: var(--turquesa); }
        .ac .ac-casillas .llena:nth-child(3n) { background: var(--coral); }
        .ac form { display: grid; gap: 18px; }
        .ac .ac-campo label { display: block; font-weight: 700; font-size: 16px; margin-bottom: 6px; }
        .ac .ac-campo input, .ac .ac-campo select { width: 100%; min-height: 52px; padding: 12px 14px; border: 2px solid #8791ab; border-radius: 12px; background: #fff; color: var(--noche); font: inherit; }
        .ac .ac-check { display: flex; gap: 12px; align-items: flex-start; font-size: 15px; line-height: 1.5; cursor: pointer; }
        .ac .ac-check input { width: 24px; height: 24px; flex-shrink: 0; margin: 0; accent-color: var(--noche); }
        .ac :is(input, select, button, a):focus-visible { outline: 3px solid var(--turquesa); outline-offset: 2px; }
        .ac .ac-boton { min-height: 56px; border: 0; border-radius: 14px; background: var(--amarillo); color: var(--noche); font-family: var(--titulos); font-weight: 600; font-size: 20px; cursor: pointer; }
        .ac .ac-boton:disabled { opacity: .65; cursor: default; }
        .ac .ac-peq { font-size: 14px; line-height: 1.55; color: #4b5570; margin: 0; }
        .ac .ac-error { margin: 0; padding: 12px 14px; border-radius: 12px; background: #ffe9e6; color: #8c1d12; font-size: 16px; }
        .ac .ac-tarjeta + .ac-error, .ac .ac-intro + .ac-error { margin-bottom: 18px; }
        .ac footer { width: 100%; max-width: 520px; margin: 0 auto; padding: 0 18px 8px; }
        .ac footer nav { display: flex; gap: 18px; flex-wrap: wrap; font-size: 14px; color: #d5dbeb; margin-bottom: 12px; }
        @media (min-width: 640px) { .ac main { padding-top: 64px; } .ac .ac-tarjeta { padding: 30px 28px; } }
        @media (prefers-reduced-motion: reduce) { .ac .ac-casillas span { transition: none; } }
      `}</style>
    </div>
  )
}
