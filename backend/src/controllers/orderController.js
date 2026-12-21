import mongoose from 'mongoose'
import Order, { DELIVERY_TYPES, PAYMENTS, STATUSES } from '../models/Order.js'
import Coupon from '../models/Coupon.js'
import Neighborhood from '../models/Neighborhood.js'
import Product from '../models/Product.js'
import Store from '../models/Store.js'
import { nextSequence } from '../models/Counter.js'
import { httpError } from '../utils/httpError.js'
import { assertValidId } from '../utils/validateId.js'
import { toOrder } from '../utils/serializers.js'
import { signToken } from '../utils/token.js'
import { isStoreOpen, parseSchedule, MAX_DAYS_AHEAD } from '../utils/schedule.js'
import { money, parseDecimal } from '../utils/number.js'
import { buildLines } from '../utils/orderLines.js'
import { evaluateCoupon, normalizeCode } from '../utils/coupon.js'
import { buildOrderFilter } from '../utils/orderFilter.js'
import { buildOrdersCsv } from '../utils/ordersCsv.js'

const DAY_MS = 24 * 60 * 60 * 1000
// Um pedido aceito há mais tempo que isso não sai mais sozinho na impressora
const PRINT_WINDOW_MS = 12 * 60 * 60 * 1000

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

  const store = (await Store.findById('loja')) ?? new Store()

  // Entrega (com endereço e taxa) ou retirada no local (sem endereço)
  const tipoEntrega = body.tipoEntrega ?? 'entrega'
  const isPickup = tipoEntrega === 'retirada'
  if (!DELIVERY_TYPES.includes(tipoEntrega)) {
    errors.tipoEntrega = 'Escolha entrega ou retirada no local.'
  } else if (isPickup && !store.retiradaAtiva) {
    errors.tipoEntrega = 'A retirada no local não está disponível. Escolha a entrega.'
  }
  const address = isPickup ? { endereco: {}, taxa: 0 } : await readAddress(body, errors)

  const observacao = text(body.observacao)
  if (observacao.length > 200)
    errors.observacao = 'A observação deve ter no máximo 200 caracteres.'

  if (!PAYMENTS.includes(body.pagamento)) {
    errors.pagamento = 'Escolha a forma de pagamento (Pix, cartão ou dinheiro).'
  }

  // Itens: os produtos e os preços vêm do banco
  const cart = await buildLines(body.itens)
  if (cart.error) errors.itens = cart.error
  const leadHours = cart.leadHours ?? 0

  // Agendamento: obrigatório com produto sob encomenda ou com a loja fechada
  const storeOpen = isStoreOpen(store)
  const dataAgendamento = text(body.dataAgendamento)
  const horaAgendamento = text(body.horaAgendamento)
  let agendamento = null

  // O cliente marcou "Agendar": sem a data, avisa em vez de virar imediato
  const wantsSchedule = body.entregaTipo === 'agendada'

  if (
    dataAgendamento ||
    horaAgendamento ||
    wantsSchedule ||
    cart.mustSchedule ||
    !storeOpen
  ) {
    const now = Date.now()

    if (!dataAgendamento) {
      errors.dataAgendamento = cart.mustSchedule
        ? 'Seu carrinho tem produto sob encomenda. Escolha a data.'
        : storeOpen
          ? 'Escolha a data.'
          : 'A loja está fechada agora. Escolha a data.'
    } else if (!horaAgendamento) {
      errors.horaAgendamento = 'Escolha o horário.'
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
    discount = evaluateCoupon(coupon, cart, tipoEntrega)
    if (discount.error) errors.cupom = discount.error
  }

  const taxaEntrega = discount.freteGratis ? 0 : money(address.taxa)
  const total = money((cart.subtotal ?? 0) - (discount.desconto ?? 0) + taxaEntrega)

  // Troco: só no dinheiro. Vazio = o cliente não precisa de troco.
  const trocoPara = body.pagamento === 'dinheiro' ? parseDecimal(body.trocoPara) : null
  if (trocoPara !== null) {
    if (!(trocoPara > 0 && trocoPara <= 9999.99))
      errors.trocoPara = 'Digite um valor válido, como 50,00, ou deixe vazio.'
    else if (Object.keys(errors).length === 0 && trocoPara < total)
      errors.trocoPara = `O valor não pode ser menor que o total do pedido (R$ ${total.toFixed(2).replace('.', ',')}).`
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

  let order
  try {
    order = await Order.create({
      numero: await nextSequence('pedido'),
      usuario: req.user?._id ?? null,
      cliente: { nome, telefone },
      tipoEntrega,
      endereco: address.endereco,
      itens: cart.lines,
      subtotal: cart.subtotal,
      cupom: coupon
        ? { cupom: coupon._id, codigo: coupon.codigo, tipo: coupon.tipo }
        : null,
      desconto: discount.desconto,
      taxaEntrega,
      total,
      pagamento: body.pagamento,
      trocoPara,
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

// Confere o endereço de entrega. Os problemas vão para "errors".
async function readAddress(body, errors) {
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

  const referencia = text(body.referencia)
  if (!referencia) errors.referencia = 'Informe um ponto de referência.'
  else if (referencia.length < 3)
    errors.referencia = 'A referência deve ter pelo menos 3 caracteres.'
  else if (referencia.length > 120)
    errors.referencia = 'A referência deve ter no máximo 120 caracteres.'

  // Bairro: precisa existir e estar ativo (a taxa vem do cadastro dele)
  let neighborhood = null
  if (!body.bairroId) {
    errors.bairroId = 'Selecione o bairro.'
  } else if (!mongoose.isObjectIdOrHexString(body.bairroId)) {
    errors.bairroId = 'Selecione um bairro válido.'
  } else {
    neighborhood = await Neighborhood.findById(body.bairroId)
    if (!neighborhood?.ativo) {
      errors.bairroId = 'Não entregamos nesse bairro. Selecione outro.'
    }
  }

  return {
    endereco: { rua, numero, bairro: neighborhood?.nome ?? '', complemento, referencia },
    taxa: neighborhood?.taxa ?? 0,
  }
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

// Filtros do painel. A categoria vale para pedidos com PELO MENOS um produto
// dela; "categoryProducts" serve para somar só esses produtos nos totais.
async function readOrderFilter(query) {
  const { filter, sort } = buildOrderFilter(query)
  if (!query.categoria) return { filter, sort, categoryProducts: null }

  if (!mongoose.isObjectIdOrHexString(query.categoria)) {
    throw httpError(400, 'Categoria inválida.')
  }
  const categoryProducts = await Product.find({ categoria: query.categoria }).distinct('_id')
  filter['itens.produto'] = { $in: categoryProducts }
  return { filter, sort, categoryProducts }
}

// Totais de todos os pedidos filtrados (cancelados não entram nos valores)
async function summarize(filter, categoryProducts) {
  const sumValid = (value) => ({
    $sum: {
      $cond: [{ $eq: ['$status', 'cancelado'] }, 0, { $ifNull: [value, 0] }],
    },
  })
  // Soma um campo só nos itens da categoria escolhida
  const sumCategory = (field) =>
    sumValid({
      $sum: {
        $map: {
          input: {
            $filter: {
              input: '$itens',
              cond: { $in: ['$$this.produto', categoryProducts ?? []] },
            },
          },
          in: `$$this.${field}`,
        },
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
        vendidoCategoria: sumCategory('subtotal'),
        itensCategoria: sumCategory('quantidade'),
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
    // Só com o filtro de categoria: produtos dela, antes do desconto de cupom
    categoria: categoryProducts && {
      totalVendido: money(result?.vendidoCategoria ?? 0),
      itens: result?.itensCategoria ?? 0,
    },
  }
}

// GET /api/pedidos (somente admin). Os filtros estão em utils/orderFilter.js
export async function listOrders(req, res) {
  const { filter, sort, categoryProducts } = await readOrderFilter(req.query)
  const [page, resumo, bairros] = await Promise.all([
    paginate(req.query, filter, sort),
    summarize(filter, categoryProducts),
    Order.distinct('endereco.bairro'),
  ])
  res.json({
    ...page,
    resumo,
    // Pedidos de retirada não têm bairro
    bairros: bairros.filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt')),
  })
}

// GET /api/pedidos/exportar (somente admin): mesmos filtros, em planilha CSV
export async function exportOrders(req, res) {
  const { filter, sort } = await readOrderFilter(req.query)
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

// Junta ao pedido quantas compras o cliente já fez na loja (aparece no cupom
// impresso). Conta pelo telefone e, se estava logado, também pela conta.
export async function withCustomerTotal(order) {
  const { telefone } = order.cliente
  // Sem telefone (pedido lançado pela loja), conta só o próprio pedido
  const same = [telefone ? { 'cliente.telefone': telefone } : { _id: order._id }]
  if (order.usuario) same.push({ usuario: order.usuario })
  const pedidosDoCliente = await Order.countDocuments({
    $or: same,
    status: { $ne: 'cancelado' },
  })
  return { ...toOrder(order), pedidosDoCliente }
}

// GET /api/pedidos/alertas (somente admin): o painel consulta de tempos em
// tempos para tocar o aviso de pedido novo e saber o que falta imprimir.
export async function getAlerts(req, res) {
  const [total, novos, impressao] = await Promise.all([
    Order.countDocuments({ status: 'novo' }),
    Order.find({ status: 'novo' }).sort({ numero: 1 }).limit(20),
    Order.find({
      naFilaDeImpressao: true,
      aceitoEm: { $gte: new Date(Date.now() - PRINT_WINDOW_MS) },
    })
      .sort({ aceitoEm: 1 })
      .limit(10)
      .select('_id'),
  ])
  res.json({
    total,
    novos: novos.map(toOrder),
    impressao: impressao.map((order) => String(order._id)),
    // Renova o login uma vez por dia: o painel fica aberto o tempo todo e o
    // aviso de pedidos não pode parar porque a sessão venceu
    ...(Date.now() - req.loginAt > DAY_MS ? { token: signToken(req.user) } : {}),
  })
}

// POST /api/pedidos/:id/imprimir (somente admin): tira o pedido da fila e
// devolve os dados. Só um computador consegue, para não imprimir em dobro.
export async function takeFromPrintQueue(req, res) {
  const NOT_FOUND = 'Pedido não encontrado.'
  assertValidId(req.params.id, NOT_FOUND)
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, naFilaDeImpressao: true },
    { $set: { naFilaDeImpressao: false } },
    { returnDocument: 'after' },
  )
  if (!order) throw httpError(409, 'Este pedido já foi impresso.')
  res.json(await withCustomerTotal(order))
}

// PATCH /api/pedidos/:id/pagamento (somente admin): pago ou a pagar
export async function updateOrderPayment(req, res) {
  const NOT_FOUND = 'Pedido não encontrado.'
  assertValidId(req.params.id, NOT_FOUND)
  if (typeof req.body?.pago !== 'boolean') {
    throw httpError(400, 'Informe se o pedido foi pago.')
  }
  const order = await Order.findByIdAndUpdate(
    req.params.id,
    { $set: { pago: req.body.pago, valorPago: 0 } },
    { returnDocument: 'after' },
  )
  if (!order) throw httpError(404, NOT_FOUND)
  res.json(await withCustomerTotal(order))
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

  res.json(
    req.user.perfil === 'admin' ? await withCustomerTotal(order) : toOrder(order),
  )
}

// PATCH /api/pedidos/:id/status (somente admin)
// Aceitar = sair de "novo": o pedido entra na fila de impressão e, se for Pix,
// fica como pago (a loja só aceita depois de conferir o comprovante).
// "statusAtual" (opcional) evita que dois aparelhos respondam o mesmo pedido.
export async function updateOrderStatus(req, res) {
  const NOT_FOUND = 'Pedido não encontrado.'
  assertValidId(req.params.id, NOT_FOUND)

  const { status, statusAtual } = req.body ?? {}
  if (!STATUSES.includes(status)) {
    throw httpError(400, 'Dados inválidos. Corrija os campos indicados.', {
      status: `Escolha um status válido: ${STATUSES.join(', ')}.`,
    })
  }

  // Devolve o pedido como estava ANTES, para saber o status anterior
  const accepts = { $and: [{ $eq: ['$status', 'novo'] }, !['novo', 'cancelado'].includes(status)] }
  const previous = await Order.findOneAndUpdate(
    { _id: req.params.id, ...(STATUSES.includes(statusAtual) ? { status: statusAtual } : {}) },
    [
      {
        $set: {
          status,
          pago: {
            $or: [
              { $ifNull: ['$pago', false] },
              // Se pagou só uma parte, continua faltando o resto
              {
                $and: [
                  accepts,
                  { $eq: ['$pagamento', 'pix'] },
                  { $eq: [{ $ifNull: ['$valorPago', 0] }, 0] },
                ],
              },
            ],
          },
          naFilaDeImpressao:
            status === 'novo' || status === 'cancelado'
              ? false
              : { $or: [{ $ifNull: ['$naFilaDeImpressao', false] }, accepts] },
          aceitoEm: { $cond: [accepts, '$$NOW', '$aceitoEm'] },
          updatedAt: '$$NOW',
        },
      },
    ],
    { returnDocument: 'before', updatePipeline: true },
  )
  if (!previous) {
    if (await Order.exists({ _id: req.params.id })) {
      throw httpError(409, 'Este pedido já foi respondido em outro aparelho.')
    }
    throw httpError(404, NOT_FOUND)
  }

  // Pedido cancelado devolve o uso do cupom (e, se for reativado, usa de novo)
  const wasCanceled = previous.status === 'cancelado'
  const isCanceled = status === 'cancelado'
  if (previous.cupom && wasCanceled !== isCanceled) {
    await changeCouponUses(previous.cupom.cupom, isCanceled ? -1 : 1)
  }

  res.json(await withCustomerTotal(await Order.findById(previous._id)))
}
