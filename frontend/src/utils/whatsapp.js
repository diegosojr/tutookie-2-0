import { formatPrice } from './format.js'
import { formatSchedule } from './schedule.js'

const PAYMENT_LABELS = {
  pix: 'Pix',
  cartao: 'Cartão de crédito',
  dinheiro: 'Dinheiro na entrega',
}

export const paymentLabel = (payment) => PAYMENT_LABELS[payment] ?? payment


export function buildWhatsAppMessage(order) {
  const items = order.itens
    .map(
      (item) =>
        `• ${item.quantidade}x ${item.nome} — ${formatPrice(item.subtotal)}`,
    )
    .join('\n')

  const address = order.endereco
  const fullAddress = `${address.rua}, ${address.numero}${
    address.complemento ? ` (${address.complemento})` : ''
  } — ${address.bairro}`

  const closing = {
    pix: 'Vou pagar no Pix. Segue o comprovante de pagamento.',
    cartao: 'Quero pagar no cartão de crédito. Pode me ajudar com o pagamento?',
    dinheiro:
      'Vou pagar em dinheiro na entrega. Se precisar de troco, aviso por aqui.',
  }[order.pagamento]

  return [
    `Olá! Eu sou ${order.cliente.nome} e acabei de fazer o pedido nº ${order.numero} na Tutookie.`,
    '',
    'Itens:',
    items,
    '',
    `Subtotal: ${formatPrice(order.subtotal)}`,
    ...(order.desconto > 0
      ? [`Desconto (cupom ${order.cupom.codigo}): -${formatPrice(order.desconto)}`]
      : []),
    order.cupom?.tipo === 'frete_gratis'
      ? `Entrega (${address.bairro}): grátis (cupom ${order.cupom.codigo})`
      : `Entrega (${address.bairro}): ${formatPrice(order.taxaEntrega)}`,
    `Total: ${formatPrice(order.total)}`,
    `Pagamento: ${paymentLabel(order.pagamento)}`,
    order.agendamento
      ? `Entrega agendada para: ${formatSchedule(order.agendamento)}`
      : 'Entrega: o quanto antes',
    '',
    `Endereço: ${fullAddress}`,
    `Telefone: ${order.cliente.telefone}`,
    '',
    closing,
  ].join('\n')
}

export function buildWhatsAppLink(number, message) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}