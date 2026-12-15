import mongoose from 'mongoose'
import Order, { PAYMENTS, STATUSES } from '../models/Order.js'
import Product from '../models/Product.js'
import Neighborhood from '../models/Neighborhood.js'
import { nextSequence } from '../models/Counter.js'
import { httpError } from '../utils/httpError.js'
import { assertValidId } from '../utils/validateId.js'
import { toOrder } from '../utils/serializers.js'
import { parseSchedule, MAX_DAYS_AHEAD } from '../utils/schedule.js'

const money = (value) => Math.round(Number(value) * 100) / 100
const isId = (value) =>
  typeof value === 'string' && mongoose.isObjectIdOrHexString(value)
const text = (value) => String(value ?? '').trim()

// Promoção válida: preço promocional maior que zero e menor que o preço.
function hasPromotion(product) {
  const promo = Number(product.precoPromocional)
  return promo > 0 && promo < Number(product.preco)
}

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
  } else if (!isId(body.bairroId)) {
    errors.bairroId = 'Selecione um bairro válido.'
  } else {
    neighborhood = await Neighborhood.findById(body.bairroId)
    if (!neighborhood || !neighborhood.ativo) {
      neighborhood = null
      errors.bairroId = 'Não entregamos nesse bairro. Selecione outro.'
    }
  }

  // Itens: junta repetidos e confere quantidades
  const wanted = new Map()
  if (!Array.isArray(body.itens) || body.itens.length === 0) {
    errors.itens = 'Seu carrinho está vazio.'
  } else if (body.itens.length > 30) {
    errors.itens = 'O pedido pode ter no máximo 30 produtos diferentes.'
  } else {
    for (const item of body.itens) {
      const quantity = Number(item?.quantidade)
      if (
        !isId(item?.produtoId) ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 50
      ) {
        errors.itens = 'Há um item inválido no carrinho (quantidade de 1 a 50).'
        break
      }
      wanted.set(
        item.produtoId,
        Math.min((wanted.get(item.produtoId) ?? 0) + quantity, 50),
      )
    }
  }

  // Produtos: precisam existir e estar disponíveis. O preço vem do banco.
  const lines = []
  let mustSchedule = false // algum produto é sob encomenda?
  let leadHours = 0 // maior antecedência exigida no carrinho
  if (!errors.itens) {
    const products = await Product.find({ _id: { $in: [...wanted.keys()] } })
    const byId = new Map(products.map((product) => [String(product._id), product]))

    for (const [productId, quantity] of wanted) {
      const product = byId.get(productId)
      if (!product) {
        errors.itens = 'Um dos produtos do carrinho não existe mais. Atualize o carrinho.'
        break
      }
      if (!product.disponivel) {
        errors.itens = `O produto "${product.nome}" não está disponível no momento.`
        break
      }
      const unit = money(
        hasPromotion(product) ? product.precoPromocional : product.preco,
      )
            if (product.porEncomenda) {
        mustSchedule = true
        leadHours = Math.max(leadHours, Number(product.antecedenciaHoras) || 0)
      }
      lines.push({
        produto: product._id,
        nome: product.nome,
        precoUnitario: unit,
        quantidade: quantity,
        subtotal: money(unit * quantity),
      })
    }
  }

    // Agendamento: obrigatório se houver produto sob encomenda
  const dataAgendamento = text(body.dataAgendamento)
  const horaAgendamento = text(body.horaAgendamento)
  let agendamento = null

  if (dataAgendamento || horaAgendamento || mustSchedule) {
    const when = parseSchedule(dataAgendamento, horaAgendamento)
    const now = Date.now()

    if (!dataAgendamento) {
      errors.dataAgendamento = 'Escolha a data da entrega.'
    } else if (!horaAgendamento) {
      errors.horaAgendamento = 'Escolha o horário da entrega.'
    } else if (!when) {
      errors.dataAgendamento =
        'Data ou horário inválido. Entregas de 08:00 às 22:00, de 30 em 30 minutos.'
    } else if (when.getTime() < now + leadHours * 3600000) {
      errors.dataAgendamento =
        leadHours > 0
          ? `Os produtos sob encomenda exigem agendamento com pelo menos ${leadHours} hora(s) de antecedência.`
          : 'Escolha uma data e um horário que ainda não passaram.'
    } else if (when.getTime() > now + MAX_DAYS_AHEAD * 86400000) {
      errors.dataAgendamento = `O agendamento pode ser feito com até ${MAX_DAYS_AHEAD} dias de antecedência.`
    } else {
      agendamento = when
    }
  }

  if (Object.keys(errors).length > 0) {
    throw httpError(400, 'Dados inválidos. Corrija os campos indicados.', errors)
  }

  const subtotal = money(lines.reduce((sum, line) => sum + line.subtotal, 0))
  const taxaEntrega = money(neighborhood.taxa)

  const order = await Order.create({
    numero: await nextSequence('pedido'),
    usuario: req.user?._id ?? null,
    cliente: { nome, telefone },
    endereco: { rua, numero, bairro: neighborhood.nome, complemento },
    itens: lines,
    subtotal,
    taxaEntrega,
    total: money(subtotal + taxaEntrega),
    pagamento: body.pagamento,
    agendamento,
    observacao,
  })

  res.status(201).json(toOrder(order))
}

// GET /api/pedidos?status=&pagina=&limite= (somente admin)
export async function listOrders(req, res) {
  const filter = {}

  if (req.query.status) {
    if (!STATUSES.includes(req.query.status)) {
      throw httpError(400, 'Status inválido.')
    }
    filter.status = req.query.status
  }

  const limit = Math.min(Math.max(parseInt(req.query.limite, 10) || 10, 1), 50)
  const total = await Order.countDocuments(filter)
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const page = Math.min(
    Math.max(parseInt(req.query.pagina, 10) || 1, 1),
    totalPages,
  )

  const orders = await Order.find(filter)
    .sort({ numero: -1 })
    .skip((page - 1) * limit)
    .limit(limit)

  res.json({ data: orders.map(toOrder), page, limit, total, totalPages })
}

// GET /api/pedidos/meus (cliente logado vê os próprios pedidos)
export async function listMyOrders(req, res) {
  const orders = await Order.find({ usuario: req.user._id })
    .sort({ numero: -1 })
    .limit(50)
  res.json(orders.map(toOrder))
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

  const order = await Order.findByIdAndUpdate(
    req.params.id,
    { $set: { status } },
    { returnDocument: 'after' },
  )
  if (!order) throw httpError(404, NOT_FOUND)

  res.json(toOrder(order))
}