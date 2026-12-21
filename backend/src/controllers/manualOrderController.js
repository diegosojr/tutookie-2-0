// Pedidos lançados ou editados pela loja, no painel. Diferente da compra do
// cliente: telefone, endereço e data são opcionais, a taxa e o desconto são
// livres e não valem o horário da loja nem a antecedência.
import Order, { DELIVERY_TYPES, PAYMENTS } from '../models/Order.js'
import { nextSequence } from '../models/Counter.js'
import { httpError } from '../utils/httpError.js'
import { money, parseDecimal } from '../utils/number.js'
import { buildLines, MAX_ADMIN_QUANTITY } from '../utils/orderLines.js'
import { isValidDate } from '../utils/schedule.js'
import { assertValidId } from '../utils/validateId.js'
import { withCustomerTotal } from './orderController.js'

const START_STATUSES = ['confirmado', 'em_preparo', 'saiu_para_entrega', 'entregue']
const PAYMENT_STATES = ['pago', 'a_pagar', 'parcial']
const MAX_VALUE = 9999.99
const NOT_FOUND = 'Pedido não encontrado.'
const INVALID = 'Dados inválidos. Corrija os campos indicados.'

const text = (value) => (typeof value === 'string' ? value.trim() : '')
const toReais = (value) => `R$ ${value.toFixed(2).replace('.', ',')}`

const LIMITS = {
  rua: ['A rua', 100],
  numero: ['O número', 10],
  complemento: ['O complemento', 80],
  referencia: ['A referência', 120],
  bairro: ['O bairro', 60],
}

// Item que já estava no pedido ("linha" = posição) mantém o preço combinado na
// época. Item novo entra com o preço atual do produto.
async function readItems(value, current, errors) {
  const items = Array.isArray(value) ? value : []
  const kept = []
  const added = []
  const used = new Set()

  for (const item of items) {
    if (item?.linha === undefined) {
      added.push(item)
      continue
    }
    const line = Number.isInteger(item.linha) ? current[item.linha] : undefined
    const quantity = item.quantidade
    if (
      !line ||
      used.has(item.linha) ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > MAX_ADMIN_QUANTITY
    ) {
      errors.itens = 'Há um item inválido no pedido. Abra a edição de novo.'
      return []
    }
    used.add(item.linha)
    const { nome, precoUnitario, produto, escolhas, complementos } = line
    kept.push({
      produto,
      nome,
      precoUnitario,
      quantidade: quantity,
      subtotal: money(precoUnitario * quantity),
      escolhas,
      complementos,
    })
  }

  if (kept.length + added.length === 0) {
    errors.itens = 'Adicione pelo menos um produto.'
    return []
  }
  if (added.length === 0) return kept
  const result = await buildLines(added, { admin: true })
  if (result.error) {
    errors.itens = result.error
    return []
  }
  return [...kept, ...result.lines]
}

// Vazio = zero. Devolve o valor, ou 0 e anota o erro.
function readValue(value, field, errors, max = MAX_VALUE) {
  const number = parseDecimal(value) ?? 0
  if (number >= 0 && number <= max) return money(number)
  errors[field] =
    max < MAX_VALUE
      ? `Digite um valor entre 0 e ${toReais(max)}.`
      : 'Digite um valor válido, como 10,00.'
  return 0
}

function readSchedule(date, time, errors) {
  if (!date && !time) return null
  if (!isValidDate(date)) errors.dataAgendamento = 'Escolha uma data válida.'
  else if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
    errors.horaAgendamento = 'Escolha o horário (pode ser aproximado).'
  else return new Date(`${date}T${time}:00-03:00`)
  return null
}

// Quanto o cliente já pagou. "valorPago" só é usado no pagamento em parte.
function readPayment(body, total, errors) {
  if (!PAYMENT_STATES.includes(body.situacao)) {
    errors.situacao = 'Informe se o pedido foi pago.'
    return {}
  }
  if (body.situacao !== 'parcial') {
    return { pago: body.situacao === 'pago', valorPago: 0 }
  }
  const paid = parseDecimal(body.valorPago)
  if (!(paid > 0 && paid < total)) {
    errors.valorPago = `Digite quanto o cliente já pagou, menos que ${toReais(total)}.`
    return {}
  }
  return { pago: false, valorPago: money(paid) }
}

async function readOrder(body, currentItems = []) {
  const errors = {}

  const nome = text(body.nome)
  if (nome.length < 2 || nome.length > 80)
    errors.nome = 'Informe o nome do cliente (2 a 80 caracteres).'

  const digits = text(body.telefone).replace(/\D/g, '')
  const telefone = digits.length > 11 && digits.startsWith('55') ? digits.slice(2) : digits
  if (telefone && (telefone.length < 10 || telefone.length > 11))
    errors.telefone = 'Digite o telefone com DDD, ou deixe vazio.'

  const { tipoEntrega, pagamento } = body
  if (!DELIVERY_TYPES.includes(tipoEntrega))
    errors.tipoEntrega = 'Escolha entrega ou retirada no local.'
  const isPickup = tipoEntrega === 'retirada'
  const endereco = {}
  if (!isPickup) {
    for (const [field, [label, max]] of Object.entries(LIMITS)) {
      endereco[field] = text(body[field])
      if (endereco[field].length > max)
        errors[field] = `${label} deve ter no máximo ${max} caracteres.`
    }
  }

  const observacao = text(body.observacao)
  if (observacao.length > 200)
    errors.observacao = 'A observação deve ter no máximo 200 caracteres.'

  const itens = await readItems(body.itens, currentItems, errors)
  const subtotal = money(itens.reduce((sum, item) => sum + item.subtotal, 0))
  const taxaEntrega = isPickup ? 0 : readValue(body.taxaEntrega, 'taxaEntrega', errors)
  const desconto = errors.itens ? 0 : readValue(body.desconto, 'desconto', errors, subtotal)
  const total = money(subtotal - desconto + taxaEntrega)

  if (!PAYMENTS.includes(pagamento))
    errors.pagamento = 'Escolha a forma de pagamento (Pix, cartão ou dinheiro).'
  const payment = errors.itens ? {} : readPayment(body, total, errors)

  const trocoPara = pagamento === 'dinheiro' ? parseDecimal(body.trocoPara) : null
  const due = money(total - (payment.valorPago ?? 0))
  if (trocoPara !== null && !errors.itens && !(trocoPara >= due && trocoPara <= MAX_VALUE))
    errors.trocoPara = `Digite um valor a partir de ${toReais(due)}, ou deixe vazio.`

  const agendamento = readSchedule(
    text(body.dataAgendamento),
    text(body.horaAgendamento),
    errors,
  )

  return {
    errors,
    data: {
      cliente: { nome, telefone },
      tipoEntrega,
      endereco,
      itens,
      subtotal,
      desconto,
      taxaEntrega,
      total,
      pagamento,
      ...payment,
      trocoPara,
      agendamento,
      observacao,
    },
  }
}

function assertNoErrors(errors) {
  if (Object.keys(errors).length > 0) throw httpError(400, INVALID, errors)
}

// Manda o cupom para o computador da impressora
const printNow = () => ({ naFilaDeImpressao: true, aceitoEm: new Date() })

// POST /api/pedidos/manual (somente admin)
export async function createManualOrder(req, res) {
  const body = req.body ?? {}
  const { errors, data } = await readOrder(body)
  if (!START_STATUSES.includes(body.status))
    errors.status = 'Escolha um status válido.'
  assertNoErrors(errors)

  const order = await Order.create({
    ...data,
    numero: await nextSequence('pedido'),
    status: body.status,
    aceitoEm: new Date(),
    ...(body.imprimir === true ? printNow() : {}),
  })
  res.status(201).json(await withCustomerTotal(order))
}

// PUT /api/pedidos/:id (somente admin): troca itens, cliente, entrega e valores
export async function editOrder(req, res) {
  assertValidId(req.params.id, NOT_FOUND)
  const body = req.body ?? {}
  const current = await Order.findById(req.params.id)
  if (!current) throw httpError(404, NOT_FOUND)
  if (current.status === 'cancelado') {
    throw httpError(409, 'Este pedido está cancelado. Mude o status antes de editar.')
  }

  // As posições dos itens só valem para a versão que estava aberta na tela
  const edits = current.edicoes ?? 0
  const CHANGED = 'Este pedido foi editado em outro aparelho. Abra a edição de novo.'
  if (body.edicoes !== edits) throw httpError(409, CHANGED)

  const { errors, data } = await readOrder(body, current.toObject().itens)
  // Contato antigo que não é um número ("Não informado") continua igual
  if (!data.cliente.telefone && !/\d{8}/.test(current.cliente.telefone)) {
    data.cliente.telefone = current.cliente.telefone
  }
  assertNoErrors(errors)

  const order = await Order.findOneAndUpdate(
    {
      _id: current._id,
      status: { $ne: 'cancelado' },
      edicoes: edits === 0 ? { $in: [0, null] } : edits,
    },
    {
      $set: { ...data, ...(body.imprimir === true ? printNow() : {}) },
      $inc: { edicoes: 1 },
    },
    { returnDocument: 'after', runValidators: true },
  )
  if (!order) throw httpError(409, CHANGED)
  res.json(await withCustomerTotal(order))
}
