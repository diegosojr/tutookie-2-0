import mongoose from 'mongoose'

export const PAYMENTS = ['pix', 'cartao', 'dinheiro']
export const STATUSES = [
  'novo',
  'confirmado',
  'em_preparo',
  'saiu_para_entrega',
  'entregue',
  'cancelado',
]

// Cada item guarda o nome e o preço do momento da compra
// (se o produto mudar de preço depois, o pedido não muda).
const itemSchema = new mongoose.Schema(
  {
    produto: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    nome: { type: String, required: true },
    precoUnitario: { type: Number, required: true },
    quantidade: { type: Number, required: true },
    subtotal: { type: Number, required: true },
  },
  { _id: false },
)

const orderSchema = new mongoose.Schema(
  {
    // Número do pedido: 1, 2, 3... (gerado pelo servidor)
    numero: { type: Number, required: true, unique: true },
    // Conta do cliente, se ele estava logado (pode ser vazio)
    usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    cliente: {
      nome: { type: String, required: true },
      telefone: { type: String, required: true },
    },
    endereco: {
      rua: { type: String, required: true },
      numero: { type: String, required: true },
      bairro: { type: String, required: true },
      complemento: { type: String, default: '' },
    },
    itens: { type: [itemSchema], required: true },
    subtotal: { type: Number, required: true },
    taxaEntrega: { type: Number, required: true },
    total: { type: Number, required: true },
    pagamento: { type: String, enum: PAYMENTS, required: true },
    status: { type: String, enum: STATUSES, default: 'novo' },
    observacao: { type: String, default: '' },
    // Entrega agendada (vazio = o quanto antes)
    agendamento: { type: Date, default: null },
  },
  { timestamps: true },
)

export default mongoose.model('Order', orderSchema)