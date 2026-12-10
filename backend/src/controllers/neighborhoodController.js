import Neighborhood from '../models/Neighborhood.js'
import { httpError } from '../utils/httpError.js'
import { assertValidId } from '../utils/validateId.js'
import { toNeighborhood } from '../utils/serializers.js'

const COLLATION = { locale: 'pt', strength: 1 }
const NOT_FOUND = 'Bairro não encontrado.'

const money = (value) => Math.round(Number(value) * 100) / 100

// Aceita número (5.5) ou texto ("5,50"). Vazio vira null (erro "informe a taxa").
function parseTaxa(value) {
  if (value === undefined || value === null) return null
  if (typeof value === 'number') return money(value)
  const text = String(value).trim().replace(',', '.')
  return text === '' ? null : money(text)
}

// Regra: não pode haver dois bairros com o mesmo nome (erro 409).
async function ensureUniqueName(nome, ignoreId) {
  const name = typeof nome === 'string' ? nome.trim() : ''
  if (!name) return

  const filter = { nome: name }
  if (ignoreId) filter._id = { $ne: ignoreId }

  const exists = await Neighborhood.findOne(filter).collation(COLLATION)
  if (exists) {
    throw httpError(409, 'Já existe um bairro com esse nome.', {
      nome: 'Já existe um bairro com esse nome.',
    })
  }
}

// GET /api/bairros
export async function listNeighborhoods(req, res) {
  const neighborhoods = await Neighborhood.find()
    .collation({ locale: 'pt' })
    .sort({ nome: 1 })
  res.json(neighborhoods.map(toNeighborhood))
}

// POST /api/bairros (somente admin)
export async function createNeighborhood(req, res) {
  const { nome, taxa, ativo } = req.body ?? {}
  await ensureUniqueName(nome)

  const neighborhood = await Neighborhood.create({
    nome,
    taxa: parseTaxa(taxa),
    ativo: ativo === undefined ? true : Boolean(ativo),
  })
  res.status(201).json(toNeighborhood(neighborhood))
}

// PUT /api/bairros/:id (somente admin)
export async function updateNeighborhood(req, res) {
  assertValidId(req.params.id, NOT_FOUND)
  const neighborhood = await Neighborhood.findById(req.params.id)
  if (!neighborhood) throw httpError(404, NOT_FOUND)

  const { nome, taxa, ativo } = req.body ?? {}

  if (nome !== undefined) {
    await ensureUniqueName(nome, neighborhood._id)
    neighborhood.nome = nome
  }
  if (taxa !== undefined) neighborhood.taxa = parseTaxa(taxa)
  if (ativo !== undefined) neighborhood.ativo = Boolean(ativo)

  await neighborhood.save()
  res.json(toNeighborhood(neighborhood))
}

// DELETE /api/bairros/:id (somente admin)
export async function deleteNeighborhood(req, res) {
  assertValidId(req.params.id, NOT_FOUND)
  const neighborhood = await Neighborhood.findByIdAndDelete(req.params.id)
  if (!neighborhood) throw httpError(404, NOT_FOUND)

  res.status(204).send()
}