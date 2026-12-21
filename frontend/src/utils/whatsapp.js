import { formatPrice } from './format.js'
import { formatSchedule } from './schedule.js'
import { describeDetails } from './product.js'
import { deliveryNoun, formatAddress, isPickup } from './orders.js'

const PAYMENT_LABELS = {
  pix: 'Pix via WhatsApp',
  cartao: 'Cartão via WhatsApp',
  dinheiro: 'Dinheiro',
}

export const paymentLabel = (payment) => PAYMENT_LABELS[payment] ?? payment

// Dinheiro: "Troco para R$ 50,00 (levar R$ 15,00)". Vazio nas outras formas.
export function describeChange(order) {
  if (order.pagamento !== 'dinheiro') return ''
  if (!order.trocoPara) return 'Não precisa de troco'
  return `Troco para ${formatPrice(order.trocoPara)} (troco de ${formatPrice(order.trocoPara - order.total + (order.valorPago ?? 0))})`
}


export function buildWhatsAppMessage(order) {
  const items = order.itens
    .map(
      (item) =>
        `• ${item.quantidade}x ${item.nome} — ${formatPrice(item.subtotal)}${
          describeDetails(item) ? `\n   ${describeDetails(item)}` : ''
        }`,
    )
    .join('\n')

  const address = order.endereco
  const pickup = isPickup(order)
  const noun = deliveryNoun(order)

  const closing = {
    pix: 'Vou pagar no Pix. Segue o comprovante de pagamento.',
    cartao: 'Quero pagar no cartão de crédito. Pode me ajudar com o pagamento?',
    dinheiro: `Vou pagar em dinheiro na ${noun.toLowerCase()}. ${describeChange(order)}.`,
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
    ...(pickup
      ? []
      : [
          order.cupom?.tipo === 'frete_gratis'
            ? `Entrega (${address.bairro}): grátis (cupom ${order.cupom.codigo})`
            : `Entrega (${address.bairro}): ${formatPrice(order.taxaEntrega)}`,
        ]),
    `Total: ${formatPrice(order.total)}`,
    `Pagamento: ${paymentLabel(order.pagamento)}`,
    order.agendamento
      ? `${noun} agendada para: ${formatSchedule(order.agendamento)}`
      : `${noun}: o quanto antes`,
    '',
    ...(pickup
      ? ['Vou retirar no local.']
      : [
          `Endereço: ${formatAddress(address)}`,
          ...(address.referencia ? [`Referência: ${address.referencia}`] : []),
        ]),
    `Telefone: ${order.cliente.telefone}`,
    '',
    closing,
  ].join('\n')
}

export function buildWhatsAppLink(number, message) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}