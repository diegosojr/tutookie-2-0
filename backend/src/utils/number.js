export const money = (value) => Math.round(Number(value) * 100) / 100

// Aceita número (5.5) ou texto ("5,50", "1.234,50").
// Vazio vira null; texto inválido vira NaN.
export function parseDecimal(value) {
  if (value === undefined || value === null) return null
  if (typeof value === 'number') return value
  const text = String(value).trim()
  if (text === '') return null
  const normalized = text.includes(',')
    ? text.replace(/\./g, '').replace(',', '.')
    : text
  return /^\d+(\.\d{1,2})?$/.test(normalized) ? Number(normalized) : Number.NaN
}
