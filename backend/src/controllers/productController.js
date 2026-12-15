import mongoose from 'mongoose'
import Product from '../models/Product.js'
import Category from '../models/Category.js'
import { httpError } from '../utils/httpError.js'
import { assertValidId } from '../utils/validateId.js'
import { toComboOption, toProduct } from '../utils/serializers.js'
import { normalizeText, escapeRegex } from '../utils/text.js'
import { parseComplements } from '../utils/complements.js'
import { STORE_SORT, nextPosition, reorder } from '../utils/ordering.js'

const COLLATION = { locale: 'pt', strength: 1 }
const NOT_FOUND = 'Produto não encontrado.'
const DEFAULT_LIMIT = 8
const MAX_LIMIT = 50


function buildFilter(query) {
  const filter = {}

  const q = typeof query.q === 'string' ? normalizeText(query.q.trim()) : ''
  if (q) filter.busca = { $regex: escapeRegex(q) }

  if (query.categoria) {
    if (
      typeof query.categoria !== 'string' ||
      !mongoose.isObjectIdOrHexString(query.categoria)
    ) {
      throw httpError(400, 'Categoria inválida.')
    }
    filter.categoria = query.categoria
  }

  // Combos têm uma tela só deles no painel
  if (query.tipo === 'combo') filter.combo = { $ne: null }
  if (query.tipo === 'simples') filter.combo = null

  if (query.disponivel === 'sim') filter.disponivel = true
  if (query.disponivel === 'nao') filter.disponivel = false

  // Promoção válida: preço promocional maior que zero e menor que o preço
  if (query.promo === '1') {
    filter.$expr = {
      $and: [
        { $gt: ['$precoPromocional', 0] },
        { $lt: ['$precoPromocional', '$preco'] },
      ],
    }
  }

  // Destaques: disponíveis e com etiqueta
  if (query.destaque === '1') {
    filter.etiqueta = { $ne: '' }
    filter.disponivel = true
  }

  return filter
}

// Só aceita os campos permitidos (o "categoriaId" do formulário vira "categoria")
function pickFields(body = {}) {
  const data = {}
  const fields = [
    'nome',
    'descricao',
    'preco',
    'precoPromocional',
    'imagem',
    'etiqueta',
    'disponivel',
    'porEncomenda',
    'antecedenciaHoras',
  ]
  for (const field of fields) {
    if (body[field] !== undefined) data[field] = body[field]
  }
  if (body.categoriaId !== undefined) data.categoria = body.categoriaId
  return data
}

// Regras do combo vindas do painel. Devolve null para produto comum.
async function parseCombo(body, productId) {
  if (body === null || typeof body !== 'object') return null
  const errors = {}

  const quantidade = Number(body.quantidade)
  if (!Number.isInteger(quantidade) || quantidade < 2 || quantidade > 100)
    errors.comboQuantidade = 'Informe quantos itens o cliente escolhe, de 2 a 100.'

  const maxPorSabor = Number(body.maxPorSabor || 0)
  if (!Number.isInteger(maxPorSabor) || maxPorSabor < 0 || maxPorSabor > 100)
    errors.comboMaxPorSabor = 'Digite um número inteiro, ou deixe vazio.'

  const ids = (Array.isArray(body.produtos) ? body.produtos : []).filter(
    (id) =>
      typeof id === 'string' &&
      mongoose.isObjectIdOrHexString(id) &&
      id !== String(productId),
  )
  // Um combo não pode ter outro combo dentro
  const produtos = await Product.find({ _id: { $in: ids }, combo: null }).distinct('_id')

  if (produtos.length === 0) {
    errors.comboProdutos = 'Marque os produtos que o cliente pode escolher.'
  } else if (
    !errors.comboQuantidade &&
    !errors.comboMaxPorSabor &&
    maxPorSabor > 0 &&
    produtos.length * maxPorSabor < quantidade
  ) {
    const needed = Math.ceil(quantidade / maxPorSabor)
    errors.comboProdutos = `Com no máximo ${maxPorSabor} do mesmo sabor, marque pelo menos ${needed} produtos.`
  }

  if (Object.keys(errors).length > 0) {
    throw httpError(400, 'Dados inválidos. Corrija os campos indicados.', errors)
  }
  return { quantidade, maxPorSabor, produtos }
}

// Complementos vindos do painel. Combo não tem complementos.
function readComplements(body, isCombo) {
  if (isCombo) return []
  const { groups, error } = parseComplements(body)
  if (error) {
    throw httpError(400, 'Dados inválidos. Corrija os campos indicados.', {
      complementos: error,
    })
  }
  return groups
}

// A categoria informada precisa existir (senão, erro 400).
async function ensureCategoryExists(categoriaId) {
  if (categoriaId === undefined || categoriaId === null || categoriaId === '') {
    return // a falta da categoria é tratada pela validação do modelo
  }

  const valid =
    typeof categoriaId === 'string' && mongoose.isObjectIdOrHexString(categoriaId)
  const exists = valid && (await Category.exists({ _id: categoriaId }))

  if (!exists) {
    throw httpError(400, 'Dados inválidos. Corrija os campos indicados.', {
      categoriaId: 'Selecione uma categoria válida.',
    })
  }
}

// Regra: não pode haver dois produtos com o mesmo nome (erro 409).
async function ensureUniqueName(nome, ignoreId) {
  const name = typeof nome === 'string' ? nome.trim() : ''
  if (!name) return

  const filter = { nome: name }
  if (ignoreId) filter._id = { $ne: ignoreId }

  const exists = await Product.findOne(filter).collation(COLLATION)
  if (exists) {
    throw httpError(409, 'Já existe um produto com esse nome.', {
      nome: 'Já existe um produto com esse nome.',
    })
  }
}

// GET /api/produtos?q=&categoria=&promo=1&disponivel=&tipo=&destaque=&pagina=&limite=
export async function listProducts(req, res) {
  const filter = buildFilter(req.query)

  const limit = Math.min(
    Math.max(parseInt(req.query.limite, 10) || DEFAULT_LIMIT, 1),
    MAX_LIMIT,
  )

  const total = await Product.countDocuments(filter)
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const page = Math.min(
    Math.max(parseInt(req.query.pagina, 10) || 1, 1),
    totalPages,
  )

  // resumo=1: sem as imagens (usado nas listas de escolha do painel)
  const products = await Product.find(filter)
    .select(req.query.resumo === '1' ? '-imagem' : '')
    .sort(STORE_SORT)
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('categoria', 'nome')

  res.json({
    data: products.map(toProduct),
    page,
    limit,
    total,
    totalPages,
  })
}

// GET /api/produtos/:id
export async function getProduct(req, res) {
  assertValidId(req.params.id, NOT_FOUND)
  const product = await Product.findById(req.params.id).populate(
    'categoria',
    'nome',
  )
  if (!product) throw httpError(404, NOT_FOUND)

  const data = toProduct(product)
  if (product.combo) {
    // Sabores que o cliente pode escolher agora, com a foto de cada produto
    const options = await Product.find({
      _id: { $in: product.combo.produtos },
      disponivel: true,
      combo: null,
    }).sort({ nome: 1 })
    data.combo.opcoes = options.map(toComboOption)
  }
  res.json(data)
}

// POST /api/produtos (somente admin)
export async function createProduct(req, res) {
  const data = pickFields(req.body)
  await ensureCategoryExists(data.categoria)
  await ensureUniqueName(data.nome)
  if (req.body?.combo) data.combo = await parseCombo(req.body.combo)
  data.complementos = readComplements(req.body?.complementos ?? null, data.combo)

  data.ordem = await nextPosition(Product)

  const product = await Product.create(data)
  await product.populate('categoria', 'nome')

  res.status(201).json(toProduct(product))
}

// PUT /api/produtos/ordem (somente admin)
export async function reorderProducts(req, res) {
  await reorder(Product, req.body?.ids)
  res.status(204).send()
}

// PUT /api/produtos/:id (somente admin)
export async function updateProduct(req, res) {
  assertValidId(req.params.id, NOT_FOUND)
  const product = await Product.findById(req.params.id)
  if (!product) throw httpError(404, NOT_FOUND)

  const data = pickFields(req.body)
  if (data.categoria !== undefined) await ensureCategoryExists(data.categoria)
  if (data.nome !== undefined) await ensureUniqueName(data.nome, product._id)
  if (req.body?.combo !== undefined) {
    data.combo = await parseCombo(req.body.combo, product._id)
  }

  const isCombo = data.combo === undefined ? product.combo : data.combo
  if (isCombo || req.body?.complementos !== undefined) {
    data.complementos = readComplements(req.body.complementos, isCombo)
  }

  product.set(data)
  await product.save()
  await product.populate('categoria', 'nome')

  res.json(toProduct(product))
}

// DELETE /api/produtos/:id (somente admin)
export async function deleteProduct(req, res) {
  assertValidId(req.params.id, NOT_FOUND)
  const product = await Product.findByIdAndDelete(req.params.id)
  if (!product) throw httpError(404, NOT_FOUND)

  res.status(204).send()
}