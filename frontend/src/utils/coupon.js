import { formatPrice } from './format.js'

export const COUPON_TYPES = [
  { value: 'porcentagem', label: 'Desconto em porcentagem (%)' },
  { value: 'valor', label: 'Desconto em reais (R$)' },
  { value: 'frete_gratis', label: 'Frete grátis' },
]

export const COUPON_SCOPES = [
  { value: 'todos', label: 'Todo o site' },
  { value: 'categorias', label: 'Categorias específicas' },
  { value: 'produtos', label: 'Produtos específicos' },
]

// "10% de desconto", "R$ 5,00 de desconto" ou "Frete grátis"
export function describeCoupon({ tipo, valor }) {
  if (tipo === 'frete_gratis') return 'Frete grátis'
  if (tipo === 'porcentagem') {
    return `${Number(valor).toLocaleString('pt-BR')}% de desconto`
  }
  return `${formatPrice(valor)} de desconto`
}
