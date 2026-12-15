import mongoose from 'mongoose'
import { httpError } from './httpError.js'

// Ordem em que os itens aparecem na loja. Quem ainda não tem o campo "ordem"
// (cadastros antigos) vem primeiro, na ordem em que foi cadastrado.
export const STORE_SORT = { ordem: 1, createdAt: 1, _id: 1 }

// Item novo entra no fim da lista
export async function nextPosition(Model) {
  const last = await Model.findOne().sort({ ordem: -1 }).select('ordem').lean()
  return (last?.ordem ?? 0) + 1
}

// Recebe os ids na ordem desejada. Pode ser só uma parte da lista (uma
// categoria, só os combos): os itens trocam de lugar entre si e os que não
// vieram ficam onde estão.
export async function reorder(Model, ids) {
  const valid =
    Array.isArray(ids) &&
    ids.length > 0 &&
    ids.every((id) => typeof id === 'string' && mongoose.isObjectIdOrHexString(id)) &&
    new Set(ids).size === ids.length
  if (!valid) throw httpError(400, 'Envie a lista de itens na ordem desejada.')

  const items = await Model.find().sort(STORE_SORT).select('ordem').lean()
  const current = items.map((item) => String(item._id))

  // Ignora um item excluído enquanto a tela estava aberta
  const existing = new Set(current)
  const wanted = ids.filter((id) => existing.has(id))
  const moving = new Set(wanted)
  let next = 0
  const result = current.map((id) => (moving.has(id) ? wanted[next++] : id))

  const positions = new Map(items.map((item) => [String(item._id), item.ordem]))
  const changes = result.flatMap((id, index) =>
    positions.get(id) === index + 1
      ? []
      : [{ updateOne: { filter: { _id: id }, update: { $set: { ordem: index + 1 } } } }],
  )
  if (changes.length > 0) await Model.bulkWrite(changes, { timestamps: false })
}
