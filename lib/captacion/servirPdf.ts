import fs from 'fs'
import type { NextApiResponse } from 'next'

export function servirPdf(res: NextApiResponse, a: { abs: string; nombre: string }, enLinea = false) {
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Length', String(fs.statSync(a.abs).size))
  res.setHeader('Content-Disposition', `${enLinea ? 'inline' : 'attachment'}; filename="${a.nombre.replace(/[^\x20-\x7e]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(a.nombre)}`)
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Robots-Tag', 'noindex')
  return new Promise<void>((ok, ko) => {
    fs.createReadStream(a.abs).on('error', ko).pipe(res).on('finish', ok).on('close', ok)
  })
}
