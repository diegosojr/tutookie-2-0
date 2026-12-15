import mongoose from 'mongoose'
import Coupon, { COUPON_TYPES, COUPON_SCOPES } from '../models/Coupon.js'
import Category from '../models/Category.js'
import Product from '../models/Product.js'
import { httpError } from '../utils/httpError.js'
import { assertValidId } from '../utils/validateId.js'
import { toCoupon } from '../utils/serializers.js'
import { money, parseDecimal } from '../utils/number.js'
import { isValidDate } from '../utils/schedule.js'
import { buildLines } from '../utils/orderLines.js'
import { evaluateCoupon, normalizeCode } from '../utils/coupon.js'

const NOT_FOUND = 'Cupom não encontrado.'
const INVALID = 'Dados inválidos. Corrija os campos indicados.'

// Fica só com os ids que existem no banco
async function existingIds(Model, ids) {
  if (!Array.isArray(ids)) return []
  const valid = ids.filter(
    (id) => typeof id === 'string' && mongoose.isObjectIdOrHexString(id),
  )
  return Model.find({ _id: { $in: valid } }).distinct('_id')
}

// Confere os dados do formulário e devolve o que será salvo.
async function parseCoupon(body) {
  const errors = {}

  const codigo = normalizeCode(body.codigo)
  if (!codigo) errors.codigo = 'Informe o nome do cupom.'
  else if (!/^[A-Z0-9_-]{3,20}$/.test(codigo))
    errors.codigo =
      'Use de 3 a 20 letras sem acento ou números, sem espaços. Exemplo: NATAL10.'

  const { tipo } = body
  if (!COUPON_TYPES.includes(tipo)) errors.tipo = 'Escolha o tipo do cupom.'

  let valor = 0
  if (tipo === 'porcentagem' || tipo === 'valor') {
    valor = parseDecimal(body.valor)
    const max = tipo === 'porcentagem' ? 100 : 9999.99
    if (valor === null) errors.valor = 'Informe o desconto.'
    else if (!(valor > 0 && valor <= max))
      errors.valor =
        tipo === 'porcentagem'
          ? 'A porcentagem deve ser maior que 0 e de no máximo 100.'
          : 'Digite um valor válido, maior que zero. Exemplo: 10,00.'
    else valor = money(valor)
  }

  // Frete grátis vale para o pedido todo
  const escopo = tipo === 'frete_gratis' ? 'todos' : (body.escopo ?? 'todos')
  if (!COUPON_SCOPES.includes(escopo)) errors.escopo = 'Escolha onde o cupom vale.'

  const categorias =
    escopo === 'categorias' ? await existingIds(Category, body.categorias) : []
  const produtos =
    escopo === 'produtos' ? await existingIds(Product, body.produtos) : []
  if (escopo === 'categorias' && categorias.length === 0)
    errors.categorias = 'Escolha pelo menos uma categoria.'
  if (escopo === 'produtos' && produtos.length === 0)
    errors.produtos = 'Escolha pelo menos um produto.'

  const pedidoMinimo = parseDecimal(body.pedidoMinimo) ?? 0
  if (!(pedidoMinimo >= 0 && pedidoMinimo <= 9999.99))
    errors.pedidoMinimo = 'Digite um valor válido, como 50,00, ou deixe vazio.'

  const validoAte = String(body.validoAte ?? '').trim()
  if (validoAte && !isValidDate(validoAte))
    errors.validoAte = 'Escolha uma data válida.'

  const limitText = String(body.limiteUsos ?? '').trim()
  const limiteUsos = limitText === '' ? null : Number(limitText)
  if (
    limiteUsos !== null &&
    (!Number.isInteger(limiteUsos) || limiteUsos < 1 || limiteUsos > 100000)
  )
    errors.limiteUsos = 'Digite um número inteiro a partir de 1, ou deixe vazio.'

  if (Object.keys(errors).length > 0) throw httpError(400, INVALID, errors)

  return {
    codigo,
    tipo,
    valor,
    escopo,
    categorias,
    produtos,
    pedidoMinimo: money(pedidoMinimo),
    validoAte,
    limiteUsos,
    ativo: body.ativo === undefined ? true : Boolean(body.ativo),
  }
}

// GET /api/cupons (somente admin)
export async function listCoupons(req, res) {
  const coupons = await Coupon.find().sort({ createdAt: -1 })
  res.json(coupons.map(toCoupon))
}

// GET /api/cupons/:id (somente admin)
export async function getCoupon(req, res) {
  assertValidId(req.params.id, NOT_FOUND)
  const coupon = await Coupon.findById(req.params.id)
  if (!coupon) throw httpError(404, NOT_FOUND)
  res.json(toCoupon(coupon))
}

// POST /api/cupons (somente admin)
export async function createCoupon(req, res) {
  const coupon = await Coupon.create(await parseCoupon(req.body ?? {}))
  res.status(201).json(toCoupon(coupon))
}

// PUT /api/cupons/:id (somente admin). Campos não enviados ficam como estão.
export async function updateCoupon(req, res) {
  assertValidId(req.params.id, NOT_FOUND)
  const current = await Coupon.findById(req.params.id)
  if (!current) throw httpError(404, NOT_FOUND)

  const body = req.body ?? {}
  const keys = Object.keys(body)
  // Só ligar/desligar não precisa conferir o resto do cupom de novo
  const changes =
    keys.length === 1 && keys[0] === 'ativo'
      ? { ativo: Boolean(body.ativo) }
      : await parseCoupon({ ...toCoupon(current), ...body })

  // "usos" não é alterado aqui (ele muda sozinho quando entram pedidos)
  const coupon = await Coupon.findByIdAndUpdate(
    current._id,
    { $set: changes },
    { returnDocument: 'after' },
  )
  if (!coupon) throw httpError(404, NOT_FOUND)
  res.json(toCoupon(coupon))
}

// DELETE /api/cupons/:id (somente admin). Os pedidos antigos não mudam.
export async function deleteCoupon(req, res) {
  assertValidId(req.params.id, NOT_FOUND)
  const coupon = await Coupon.findByIdAndDelete(req.params.id)
  if (!coupon) throw httpError(404, NOT_FOUND)
  res.status(204).send()
}

// POST /api/cupons/validar (público): mostra o desconto antes de finalizar.
// Ao fechar o pedido, tudo é conferido de novo.
export async function checkCoupon(req, res) {
  const codigo = normalizeCode(req.body?.codigo)
  if (!codigo) throw httpError(400, 'Digite o cupom.', { cupom: 'Digite o cupom.' })

  const cart = await buildLines(req.body?.itens)
  if (cart.error) throw httpError(400, cart.error, { itens: cart.error })

  const coupon = await Coupon.findOne({ codigo })
  const result = evaluateCoupon(coupon, cart, req.body?.tipoEntrega)
  if (result.error) throw httpError(400, result.error, { cupom: result.error })

  res.json({ codigo, tipo: coupon.tipo, valor: coupon.valor, ...result })
}
