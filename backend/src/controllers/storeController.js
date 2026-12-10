import Store from '../models/Store.js'
import { httpError } from '../utils/httpError.js'
import { toStore } from '../utils/serializers.js'

// GET /api/loja (público): WhatsApp e chave Pix mostrados na finalização
export async function getStore(req, res) {
  const store = (await Store.findById('loja')) ?? new Store()
  res.json(toStore(store))
}

// PUT /api/loja (somente admin)
export async function updateStore(req, res) {
  const { whatsapp, pixChave, pixNome } = req.body ?? {}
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