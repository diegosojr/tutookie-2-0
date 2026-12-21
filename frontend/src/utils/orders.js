
import { formatPrice } from './format.js'

export const STATUS_LABELS = {
  novo: 'Novo',
  confirmado: 'Confirmado',
  em_preparo: 'Em preparo',
  saiu_para_entrega: 'Saiu para entrega',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
}

export const STATUS_OPTIONS = Object.entries(STATUS_LABELS).map(
  ([value, label]) => ({ value, label }),
)

export const isPickup = (order) => order.tipoEntrega === 'retirada'

const PICKUP_LABELS = {
  saiu_para_entrega: 'Pronto para retirada',
  entregue: 'Retirado',
}

// Na retirada, "Saiu para entrega" vira "Pronto para retirada"
export function statusLabel(status, tipoEntrega) {
  const pickup = tipoEntrega === 'retirada' && PICKUP_LABELS[status]
  return pickup || (STATUS_LABELS[status] ?? status)
}

// "Rua A, 10 (apto 2)". Pedido lançado pela loja pode ter partes vazias.
export function formatStreet({ rua, numero, complemento }) {
  const street = [rua, numero].filter(Boolean).join(', ')
  return [street, complemento && `(${complemento})`].filter(Boolean).join(' ')
}

// "Rua A, 10 (apto 2) — Centro"
export const formatAddress = (address) =>
  [formatStreet(address), address.bairro].filter(Boolean).join(' — ') ||
  'Endereço não informado'

// Quanto falta receber: zero se pagou tudo
export const amountDue = (order) =>
  order.pago ? 0 : Math.round((order.total - (order.valorPago ?? 0)) * 100) / 100

export const hasPhone = (order) =>
  order.cliente.telefone.replace(/\D/g, '').length >= 10

// "Pago", "A pagar" ou "Falta R$ 35,00"
export function paidLabel(order) {
  if (order.pago) return 'Pago'
  return order.valorPago > 0 ? `Falta ${formatPrice(amountDue(order))}` : 'A pagar'
}

// "Entrega agendada para: ..." ou "Retirada: o quanto antes"
export const deliveryNoun = (order) => (isPickup(order) ? 'Retirada' : 'Entrega')

export function statusTagClass(status) {
  if (status === 'novo') return 'status-tag--new'
  if (status === 'entregue') return 'status-tag--yes'
  if (status === 'cancelado') return 'status-tag--no'
  return 'status-tag--info'
}

export function formatDateTime(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

export function formatPhone(value) {
  const digits = String(value ?? '').replace(/\D/g, '')
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  }
  return String(value ?? '')
}

// Link que abre o WhatsApp do cliente (telefone com DDD, sem o código do país)
export function whatsappToCustomer(phone, text = '') {
  const digits = String(phone ?? '').replace(/\D/g, '')
  const query = text ? `?text=${encodeURIComponent(text)}` : ''
  return `https://wa.me/55${digits}${query}`
}