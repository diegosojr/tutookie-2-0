import { DELIVERY_TYPES, PAYMENTS, STATUSES } from '../models/Order.js'
import { httpError } from './httpError.js'
import { escapeRegex, normalizeText } from './text.js'
import { endOfDay, isValidDate, startOfDay } from './schedule.js'

// Busca por nome sem diferenciar acentos: "jose" encontra "José"
const ACCENTS = {
  a: '[aáàâãä]',
  e: '[eéèêë]',
  i: '[iíìîï]',
  o: '[oóòôõö]',
  u: '[uúùûü]',
  c: '[cç]',
}
const accentRegex = (text) =>
  escapeRegex(normalizeText(text)).replace(/[aeiouc]/g, (letter) => ACCENTS[letter])

const asText = (value) => (typeof value === 'string' ? value.trim() : '')

// Filtros do painel: ?q=&status=&pagamento=&tipoEntrega=&bairro=&periodo=&de=&ate=
// periodo "pedido" = data da compra; "entrega" = data agendada da entrega.
export function buildOrderFilter(query) {
  const filter = {}

  const status = asText(query.status)
  if (status) {
    if (!STATUSES.includes(status)) throw httpError(400, 'Status inválido.')
    filter.status = status
  }

  const payment = asText(query.pagamento)
  if (payment) {
    if (!PAYMENTS.includes(payment)) {
      throw httpError(400, 'Forma de pagamento inválida.')
    }
    filter.pagamento = payment
  }

  const type = asText(query.tipoEntrega)
  if (type) {
    if (!DELIVERY_TYPES.includes(type)) {
      throw httpError(400, 'Tipo de entrega inválido.')
    }
    // Os pedidos antigos não têm este campo: todos eram de entrega
    filter.tipoEntrega = type === 'entrega' ? { $ne: 'retirada' } : type
  }

  const bairro = asText(query.bairro)
  if (bairro) filter['endereco.bairro'] = bairro

  const de = asText(query.de)
  const ate = asText(query.ate)
  if ((de && !isValidDate(de)) || (ate && !isValidDate(ate))) {
    throw httpError(400, 'Data inválida.')
  }
  if (de && ate && de > ate) {
    throw httpError(400, 'A data inicial deve ser antes da data final.')
  }

  const byDelivery = query.periodo === 'entrega'
  const range = {}
  if (de) range.$gte = startOfDay(de)
  if (ate) range.$lte = endOfDay(ate)
  if (byDelivery) filter.agendamento = { $ne: null, ...range }
  else if (de || ate) filter.createdAt = range

  // Número do pedido, telefone ou nome do cliente
  const q = asText(query.q).replace(/^(nº|n°|#)\s*/i, '')
  if (q) {
    const digits = q.replace(/\D/g, '')
    if (!digits || !/^[\d\s()+-]+$/.test(q)) {
      filter['cliente.nome'] = { $regex: accentRegex(q), $options: 'i' }
    } else if (digits.length >= 8) {
      filter['cliente.telefone'] = { $regex: digits }
    } else {
      filter.numero = Number(digits)
    }
  }

  // Por entrega: as mais próximas primeiro. Senão: pedidos mais novos primeiro.
  const sort = byDelivery ? { agendamento: 1, numero: 1 } : { numero: -1 }
  return { filter, sort }
}
