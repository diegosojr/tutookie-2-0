import mongoose from 'mongoose'
import Order, { PAYMENTS, STATUSES } from '../models/Order.js'
import Coupon from '../models/Coupon.js'
import Neighborhood from '../models/Neighborhood.js'
import Store from '../models/Store.js'
import { nextSequence } from '../models/Counter.js'
import { httpError } from '../utils/httpError.js'
import { assertValidId } from '../utils/validateId.js'
import { toOrder } from '../utils/serializers.js'
import { isStoreOpen, parseSchedule, MAX_DAYS_AHEAD } from '../utils/schedule.js'
import { money } from '../utils/number.js'
import { buildLines } from '../utils/orderLines.js'
import { evaluateCoupon, normalizeCode } from '../utils/coupon.js'
import { buildOrderFilter } from '../utils/orderFilter.js'
import { buildOrdersCsv } from '../utils/ordersCsv.js'

const text = (value) => String(value ?? '').trim()

// POST /api/pedidos
// Pode ser feito por visitante ou por cliente logado. Os PREÇOS e a TAXA
// são sempre calculados aqui no servidor (o site só diz "o quê" e "quanto").
export async function createOrder(req, res) {
  const body = req.body ?? {}
  const errors = {}

  const nome = text(body.nome)
  if (!nome) errors.nome = 'Informe seu nome.'
  else if (nome.length < 2) errors.nome = 'O nome deve ter pelo menos 2 caracteres.'
  else if (nome.length > 80) errors.nome = 'O nome deve ter no máximo 80 caracteres.'

  const telefone = text(body.telefone).replace(/\D/g, '')
  if (!telefone) errors.telefone = 'Informe seu telefone.'
  else if (telefone.length < 10 || telefone.length > 11)
    errors.telefone = 'Digite um telefone válido com DDD. Exemplo: (83) 99999-9999.'

  const rua = text(body.rua)
  if (!rua) errors.rua = 'Informe a rua.'
  else if (rua.length < 3) errors.rua = 'A rua deve ter pelo menos 3 caracteres.'
  else if (rua.length > 100) errors.rua = 'A rua deve ter no máximo 100 caracteres.'

  const numero = text(body.numero)
  if (!numero) errors.numero = 'Informe o número (ou S/N).'
  else if (numero.length > 10)
    errors.numero = 'O número deve ter no máximo 10 caracteres.'

  const complemento = text(body.complemento)
  if (complemento.length > 80)
    errors.complemento = 'O complemento deve ter no máximo 80 caracteres.'

  const observacao = text(body.observacao)
  if (observacao.length > 200)
    errors.observacao = 'A observação deve ter no máximo 200 caracteres.'

  if (!PAYMENTS.includes(body.pagamento)) {
    errors.pagamento = 'Escolha a forma de pagamento (Pix, cartão ou dinheiro).'
  }

  // Bairro: precisa existir e estar ativo (a taxa vem do cadastro dele)
  let neighborhood = null
  if (!body.bairroId) {
    errors.bairroId = 'Selecione o bairro.'
  } else if (!mongoose.isObjectIdOrHexString(body.bairroId)) {
    errors.bairroId = 'Selecione um bairro válido.'
  } else {
    neighborhood = await Neighborhood.findById(body.bairroId)
    if (!neighborhood || !neighborhood.ativo) {
      neighborhood = null
      errors.bairroId = 'Não entregamos nesse bairro. Selecione outro.'
    }
  }

  // Itens: os produtos e os preços vêm do banco
  const cart = await buildLines(body.itens)
  if (cart.error) errors.itens = cart.error
  const leadHours = cart.leadHours ?? 0

  // Agendamento: obrigatório com produto sob encomenda ou com a loja fechada
  const store = (await Store.findById('loja')) ?? new Store()
  const storeOpen = isStoreOpen(store)
  const dataAgendamento = text(body.dataAgendamento)
  const horaAgendamento = text(body.horaAgendamento)
  let agendamento = null

  if (dataAgendamento || horaAgendamento || cart.mustSchedule || !storeOpen) {
    const now = Date.now()

    if (!dataAgendamento) {
      errors.dataAgendamento = cart.mustSchedule
        ? 'Seu carrinho tem produto sob encomenda. Escolha a data da entrega.'
        : storeOpen
          ? 'Escolha a data da entrega.'
          : 'A loja está fechada agora. Escolha a data da entrega.'
    } else if (!horaAgendamento) {
      errors.horaAgendamento = 'Escolha o horário da entrega.'
    } else {
      const when = parseSchedule(dataAgendamento, horaAgendamento, store.horarios)
      if (when.error) {
        errors[when.field] = when.error
      } else if (when.date.getTime() < now + leadHours * 3600000) {
        errors.dataAgendamento =
          leadHours > 0
            ? `Os produtos sob encomenda exigem agendamento com pelo menos ${leadHours} hora(s) de antecedência.`
            : 'Escolha uma data e um horário que ainda não passaram.'
      } else if (when.date.getTime() > now + MAX_DAYS_AHEAD * 86400000) {
        errors.dataAgendamento = `O agendamento pode ser feito com até ${MAX_DAYS_AHEAD} dias de antecedência.`
      } else {
        agendamento = when.date
      }
    }
  }

  // Cupom (opcional)
  const couponCode = normalizeCode(body.cupom)
  let coupon = null
  let discount = { desconto: 0, freteGratis: false }
  if (couponCode && !cart.error) {
    coupon = await Coupon.findOne({ codigo: couponCode })
    discount = evaluateCoupon(coupon, cart)
    if (discount.error) errors.cupom = discount.error
  }

  if (Object.keys(errors).length > 0) {
    throw httpError(400, 'Dados inválidos. Corrija os campos indicados.', errors)
  }

  // Conta o uso do cupom. A condição impede passar do limite mesmo com
  // duas compras ao mesmo tempo.
  if (coupon) {
    const reserved = await Coupon.findOneAndUpdate(
      {
        _id: coupon._id,
        ativo: true,
        $or: [{ limiteUsos: null }, { $expr: { $lt: ['$usos', '$limiteUsos'] } }],
      },
      { $inc: { usos: 1 } },
    )
    if (!reserved) {
      throw httpError(400, 'Dados inválidos. Corrija os campos indicados.', {
        cupom: 'Este cupom não está mais disponível.',
      })
    }
  }

  const taxaEntrega = discount.freteGratis ? 0 : money(neighborhood.taxa)

  let order
  try {
    order = await Order.create({
      numero: await nextSequence('pedido'),
      usuario: req.user?._id ?? null,
      cliente: { nome, telefone },
      endereco: { rua, numero, bairro: neighborhood.nome, complemento },
      itens: cart.lines,
      subtotal: cart.subtotal,
      cupom: coupon
        ? { cupom: coupon._id, codigo: coupon.codigo, tipo: coupon.tipo }
        : null,
      desconto: discount.desconto,
      taxaEntrega,
      total: money(cart.subtotal - discount.desconto + taxaEntrega),
      pagamento: body.pagamento,
      agendamento,
      observacao,
    })
  } catch (error) {
    // O pedido não foi salvo: devolve o uso do cupom
    if (coupon) await changeCouponUses(coupon._id, -1)
    throw error
  }

  res.status(201).json(toOrder(order))
}

function changeCouponUses(id, amount) {
  return Coupon.updateOne(
    amount < 0 ? { _id: id, usos: { $gt: 0 } } : { _id: id },
    { $inc: { usos: amount } },
  )
}

// Lê ?pagina= e ?limite= e devolve uma página de pedidos
async function paginate(query, filter, sort) {
  const limit = Math.min(Math.max(parseInt(query.limite, 10) || 10, 1), 50)
  const total = await Order.countDocuments(filter)
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const page = Math.min(Math.max(parseInt(query.pagina, 10) || 1, 1), totalPages)

  const orders = await Order.find(filter)
    .sort(sort)
    .skip((page - 1) * limit)
    .limit(limit)

  return { data: orders.map(toOrder), page, limit, total, totalPages }
}

// Totais de todos os pedidos filtrados (cancelados não entram nos valores)
async function summarize(filter) {
  const sumValid = (value) => ({
    $sum: {
      $cond: [{ $eq: ['$status', 'cancelado'] }, 0, { $ifNull: [value, 0] }],
    },
  })
  const [result] = await Order.aggregate([
    { $match: filter },
    {
      $group: {
        _id: null,
        todos: { $sum: 1 },
        pedidos: sumValid(1),
        totalVendido: sumValid('$total'),
        descontos: sumValid('$desconto'),
        entregas: sumValid('$taxaEntrega'),
      },
    },
  ])
  const { todos, pedidos, totalVendido, descontos, entregas } = result ?? {
    todos: 0,
    pedidos: 0,
    totalVendido: 0,
    descontos: 0,
    entregas: 0,
  }

  return {
    pedidos,
    cancelados: todos - pedidos,
    totalVendido: money(totalVendido),
    ticketMedio: pedidos > 0 ? money(totalVendido / pedidos) : 0,
    descontos: money(descontos),
    entregas: money(entregas),
  }
}

// GET /api/pedidos (somente admin). Os filtros estão em utils/orderFilter.js
export async function listOrders(req, res) {
  const { filter, sort } = buildOrderFilter(req.query)
  const [page, resumo, bairros] = await Promise.all([
    paginate(req.query, filter, sort),
    summarize(filter),
    Order.distinct('endereco.bairro'),
  ])
  bairros.sort((a, b) => a.localeCompare(b, 'pt'))
  res.json({ ...page, resumo, bairros })
}

// GET /api/pedidos/exportar (somente admin): mesmos filtros, em planilha CSV
export async function exportOrders(req, res) {
  const { filter, sort } = buildOrderFilter(req.query)
  const orders = await Order.find(filter).sort(sort).lean()
  res
    .attachment('pedidos-tutookie.csv')
    .type('text/csv; charset=utf-8')
    .send(buildOrdersCsv(orders))
}

// GET /api/pedidos/meus?pagina=&limite= (cliente logado vê os próprios pedidos)
export async function listMyOrders(req, res) {
  res.json(await paginate(req.query, { usuario: req.user._id }, { numero: -1 }))
}

// GET /api/pedidos/:id (admin ou dono do pedido)
export async function getOrder(req, res) {
  const NOT_FOUND = 'Pedido não encontrado.'
  assertValidId(req.params.id, NOT_FOUND)

  const order = await Order.findById(req.params.id)
  if (!order) throw httpError(404, NOT_FOUND)

  const isOwner = order.usuario && String(order.usuario) === String(req.user._id)
  if (req.user.perfil !== 'admin' && !isOwner) {
    throw httpError(403, 'Você não tem permissão para ver este pedido.')
  }

  res.json(toOrder(order))
}

// PATCH /api/pedidos/:id/status (somente admin)
export async function updateOrderStatus(req, res) {
  const NOT_FOUND = 'Pedido não encontrado.'
  assertValidId(req.params.id, NOT_FOUND)

  const { status } = req.body ?? {}
  if (!STATUSES.includes(status)) {
    throw httpError(400, 'Dados inválidos. Corrija os campos indicados.', {
      status: `Escolha um status válido: ${STATUSES.join(', ')}.`,
    })
  }

  // Devolve o pedido como estava ANTES, para saber o status anterior
  const previous = await Order.findByIdAndUpdate(
    req.params.id,
    { $set: { status } },
    { returnDocument: 'before' },
  )
  if (!previous) throw httpError(404, NOT_FOUND)

  // Pedido cancelado devolve o uso do cupom (e, se for reativado, usa de novo)
  const wasCanceled = previous.status === 'cancelado'
  const isCanceled = status === 'cancelado'
  if (previous.cupom && wasCanceled !== isCanceled) {
    await changeCouponUses(previous.cupom.cupom, isCanceled ? -1 : 1)
  }

  res.json({ ...toOrder(previous), status })
}
