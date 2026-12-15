import Store from '../models/Store.js'
import StoreImages, { IMAGE_FIELDS } from '../models/StoreImages.js'
import { httpError } from '../utils/httpError.js'
import { toStore, toStoreImages } from '../utils/serializers.js'
import { parseHours } from '../utils/schedule.js'

const IMAGE_PATTERN = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/
const MAX_IMAGE_LENGTH = 3000000

// GET /api/loja (público): WhatsApp, Pix, horário e retirada
export async function getStore(req, res) {
  const store = (await Store.findById('loja')) ?? new Store()
  res.json(toStore(store))
}

// PUT /api/loja (somente admin)
export async function updateStore(req, res) {
  const { whatsapp, pixChave, pixNome, horarios, fechadaTemporariamente } =
    req.body ?? {}
  const { retiradaAtiva, retiradaEndereco, retiradaReferencia } = req.body ?? {}
  const errors = {}
  const changes = {}

  if (whatsapp !== undefined) {
    const digits = String(whatsapp).replace(/\D/g, '')
    if (!/^55\d{10,11}$/.test(digits)) {
      errors.whatsapp =
        'Informe o WhatsApp com código do país e DDD. Exemplo: 5583999597702.'
    } else {
      changes.whatsapp = digits
    }
  }

  if (pixChave !== undefined) {
    const key = String(pixChave).trim()
    if (key.length > 100) errors.pixChave = 'A chave Pix deve ter no máximo 100 caracteres.'
    else changes.pixChave = key
  }

  if (pixNome !== undefined) {
    const name = String(pixNome).trim()
    if (name.length > 60) errors.pixNome = 'O nome deve ter no máximo 60 caracteres.'
    else changes.pixNome = name
  }

  if (horarios !== undefined) {
    const result = parseHours(horarios)
    if (result.error) errors.horarios = result.error
    else changes.horarios = result.horarios
  }

  if (fechadaTemporariamente !== undefined) {
    changes.fechadaTemporariamente = Boolean(fechadaTemporariamente)
  }

  if (retiradaEndereco !== undefined) {
    const address = String(retiradaEndereco).trim()
    if (address.length > 200)
      errors.retiradaEndereco = 'O endereço deve ter no máximo 200 caracteres.'
    else changes.retiradaEndereco = address
  }

  if (retiradaReferencia !== undefined) {
    const reference = String(retiradaReferencia).trim()
    if (reference.length > 120)
      errors.retiradaReferencia = 'A referência deve ter no máximo 120 caracteres.'
    else changes.retiradaReferencia = reference
  }

  if (retiradaAtiva !== undefined) changes.retiradaAtiva = Boolean(retiradaAtiva)

  // Com a retirada ativa, o cliente precisa saber onde buscar
  if (retiradaAtiva !== undefined || retiradaEndereco !== undefined) {
    const current = (await Store.findById('loja')) ?? new Store()
    const active = changes.retiradaAtiva ?? current.retiradaAtiva
    const address = changes.retiradaEndereco ?? current.retiradaEndereco
    if (active && address.length < 5 && !errors.retiradaEndereco)
      errors.retiradaEndereco = 'Informe o endereço onde o cliente vai retirar.'
  }

  if (Object.keys(errors).length > 0) {
    throw httpError(400, 'Dados inválidos. Corrija os campos indicados.', errors)
  }

  const store = await Store.findOneAndUpdate(
    { _id: 'loja' },
    { $set: changes },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  )
  res.json(toStore(store))
}

// GET /api/loja/imagens (público): logomarca, banner e ícone da aba
export async function getStoreImages(req, res) {
  const images = (await StoreImages.findById('imagens')) ?? new StoreImages()
  res.json(toStoreImages(images))
}

// PUT /api/loja/imagens (somente admin). Imagem vazia = volta para a padrão.
export async function updateStoreImages(req, res) {
  const errors = {}
  const changes = {}

  for (const field of IMAGE_FIELDS) {
    const value = req.body?.[field]
    if (value === undefined) continue
    if (value === '') changes[field] = ''
    else if (typeof value !== 'string' || !IMAGE_PATTERN.test(value))
      errors[field] = 'A imagem deve ser um arquivo JPG, PNG ou WebP.'
    else if (value.length > MAX_IMAGE_LENGTH)
      errors[field] = 'A imagem é muito grande. Envie uma imagem menor.'
    else changes[field] = value
  }

  if (Object.keys(errors).length > 0) {
    throw httpError(400, Object.values(errors)[0], errors)
  }

  const images = await StoreImages.findOneAndUpdate(
    { _id: 'imagens' },
    { $set: changes },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  )
  res.json(toStoreImages(images))
}
