import Category from '../models/Category.js'
import Product from '../models/Product.js'
import { httpError } from '../utils/httpError.js'
import { assertValidId } from '../utils/validateId.js'
import { toCategory } from '../utils/serializers.js'
import { STORE_SORT, nextPosition, reorder } from '../utils/ordering.js'

const COLLATION = { locale: 'pt', strength: 1 }
const NOT_FOUND = 'Categoria não encontrada.'

// Quantos produtos cada categoria tem (usado na listagem).
async function countsByCategory() {
  const rows = await Product.aggregate([
    { $group: { _id: '$categoria', total: { $sum: 1 } } },
  ])
  return new Map(rows.map((row) => [String(row._id), row.total]))
}

// Regra: não pode haver duas categorias com o mesmo nome (erro 409).
async function ensureUniqueName(nome, ignoreId) {
  const name = typeof nome === 'string' ? nome.trim() : ''
  if (!name) return // a falta do nome é tratada pela validação (400)

  const filter = { nome: name }
  if (ignoreId) filter._id = { $ne: ignoreId }

  const exists = await Category.findOne(filter).collation(COLLATION)
  if (exists) {
    throw httpError(409, 'Já existe uma categoria com esse nome.', {
      nome: 'Já existe uma categoria com esse nome.',
    })
  }
}

// GET /api/categorias
export async function listCategories(req, res) {
  const [categories, counts] = await Promise.all([
    Category.find().sort(STORE_SORT),
    countsByCategory(),
  ])
  res.json(
    categories.map((category) =>
      toCategory(category, counts.get(String(category._id)) ?? 0),
    ),
  )
}

// GET /api/categorias/:id
export async function getCategory(req, res) {
  assertValidId(req.params.id, NOT_FOUND)
  const category = await Category.findById(req.params.id)
  if (!category) throw httpError(404, NOT_FOUND)

  const total = await Product.countDocuments({ categoria: category._id })
  res.json(toCategory(category, total))
}

// POST /api/categorias (somente admin)
export async function createCategory(req, res) {
  const { nome, descricao } = req.body ?? {}
  await ensureUniqueName(nome)

  const category = await Category.create({
    nome,
    descricao,
    ordem: await nextPosition(Category),
  })
  res.status(201).json(toCategory(category, 0))
}

// PUT /api/categorias/ordem (somente admin)
export async function reorderCategories(req, res) {
  await reorder(Category, req.body?.ids)
  res.status(204).send()
}

// PUT /api/categorias/:id (somente admin)
export async function updateCategory(req, res) {
  assertValidId(req.params.id, NOT_FOUND)
  const category = await Category.findById(req.params.id)
  if (!category) throw httpError(404, NOT_FOUND)

  const { nome, descricao } = req.body ?? {}

  if (nome !== undefined) {
    await ensureUniqueName(nome, category._id)
    category.nome = nome
  }
  if (descricao !== undefined) category.descricao = descricao

  await category.save()

  const total = await Product.countDocuments({ categoria: category._id })
  res.json(toCategory(category, total))
}

// DELETE /api/categorias/:id (somente admin)
export async function deleteCategory(req, res) {
  assertValidId(req.params.id, NOT_FOUND)
  const category = await Category.findById(req.params.id)
  if (!category) throw httpError(404, NOT_FOUND)

  // Regra de negócio: não excluir categoria que ainda tem produtos
  const total = await Product.countDocuments({ categoria: category._id })
  if (total > 0) {
    throw httpError(
      409,
      `Não é possível excluir: a categoria "${category.nome}" possui ${total} produto(s). Mova ou exclua os produtos antes.`,
    )
  }

  await category.deleteOne()
  res.status(204).send()
}