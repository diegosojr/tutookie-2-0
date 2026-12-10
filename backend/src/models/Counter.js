import mongoose from 'mongoose'

// Contador usado para numerar os pedidos em sequência.
const counterSchema = new mongoose.Schema({
  _id: String,
  seq: { type: Number, default: 0 },
})

const Counter = mongoose.model('Counter', counterSchema)

// Soma 1 ao contador de forma segura (mesmo com compras ao mesmo tempo)
// e devolve o novo número.
export async function nextSequence(name) {
  const counter = await Counter.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { returnDocument: 'after', upsert: true },
  )
  return counter.seq
}

export default Counter