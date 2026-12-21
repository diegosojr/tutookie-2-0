// "1.234,50" ou "12.5" vira número, para as contas da tela. Inválido vira zero:
// quem confere e avisa é o servidor.
export function parsePrice(value) {
  const text = String(value ?? '').trim()
  const normal = text.includes(',') ? text.replace(/\./g, '').replace(',', '.') : text
  return Number(normal) || 0
}

// 35.5 vira "35,50", para preencher campos
export const toPriceText = (value) => Number(value).toFixed(2).replace('.', ',')

// Formata um número como preço em reais. Exemplo: 14 vira "R$ 14,00".
export function formatPrice(value) {
  return Number(value).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}