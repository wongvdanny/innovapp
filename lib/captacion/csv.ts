// CSV con «;» y BOM (se abre bien en Excel). Las celdas que empiezan por = + - @ se neutralizan
// para que la hoja de cálculo no las ejecute como fórmula.
const celda = (v: unknown) => {
  let s = v === null || v === undefined ? '' : v instanceof Date ? v.toISOString() : String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
  return `"${s.replace(/"/g, '""')}"`
}
export const aCsv = (filas: unknown[][]) => String.fromCharCode(0xfeff) + filas.map(f => f.map(celda).join(';')).join('\r\n')
