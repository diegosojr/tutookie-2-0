import { money } from './number.js'
import { toLocal } from './schedule.js'

export const normalizeCode = (value) => String(value ?? '').trim().toUpperCase()

const formatPrice = (value) => `R$ ${money(value).toFixed(2).replace('.', ',')}`

// Confere se o cupom vale para estes itens e calcula o desconto.
// Devolve { error } ou { desconto, freteGratis }.
export function evaluateCoupon(coupon, { lines, subtotal }, tipoEntrega) {
  if (!coupon || !coupon.ativo) return { error: 'Cupom inválido.' }

  if (coupon.validoAte && toLocal().dateText > coupon.validoAte) {
    return { error: 'Este cupom já venceu.' }
  }
  if (coupon.limiteUsos !== null && coupon.usos >= coupon.limiteUsos) {
    return { error: 'Este cupom já atingiu o limite de usos.' }
  }
  if (subtotal < coupon.pedidoMinimo) {
    return {
      error: `Este cupom vale para compras a partir de ${formatPrice(coupon.pedidoMinimo)} em produtos.`,
    }
  }

  if (coupon.tipo === 'frete_gratis') {
    if (tipoEntrega === 'retirada') {
      return { error: 'Este cupom é de frete grátis e não vale para retirada.' }
    }
    return { desconto: 0, freteGratis: true }
  }

  // Soma só os itens em que o cupom vale
  const byCategory = coupon.escopo === 'categorias'
  const allowed = new Set(
    (byCategory ? coupon.categorias : coupon.produtos).map(String),
  )
  const eligible = money(
    lines
      .filter(
        (line) =>
          coupon.escopo === 'todos' ||
          allowed.has(String(byCategory ? line.categoria : line.produto)),
      )
      .reduce((sum, line) => sum + line.subtotal, 0),
  )
  if (eligible <= 0) {
    return { error: 'Este cupom não vale para os produtos do seu carrinho.' }
  }

  // O desconto nunca passa do valor dos itens
  const desconto =
    coupon.tipo === 'porcentagem'
      ? money((eligible * coupon.valor) / 100)
      : Math.min(coupon.valor, eligible)

  return { desconto, freteGratis: false }
}
