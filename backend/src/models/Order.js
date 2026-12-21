import mongoose from 'mongoose'

export const PAYMENTS = ['pix', 'cartao', 'dinheiro']
export const DELIVERY_TYPES = ['entrega', 'retirada']
export const STATUSES = [
  'novo',
  'confirmado',
  'em_preparo',
  'saiu_para_entrega',
  'entregue',
  'cancelado',
]

// Sabores escolhidos em um combo (quantidade por combo)
const choiceSchema = new mongoose.Schema(
  {
    produto: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    nome: String,
    quantidade: Number,
  },
  { _id: false },
)

// Complementos escolhidos (guarda o nome e o preço do momento da compra)
const complementSchema = new mongoose.Schema(
  { grupo: String, nome: String, tipo: String, preco: Number },
  { _id: false },
)

// Cada item guarda o nome e o preço do momento da compra
// (se o produto mudar de preço depois, o pedido não muda).
const itemSchema = new mongoose.Schema(
  {
    produto: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    nome: { type: String, required: true },
    precoUnitario: { type: Number, required: true },
    quantidade: { type: Number, required: true },
    subtotal: { type: Number, required: true },
    escolhas: { type: [choiceSchema], default: [] },
    complementos: { type: [complementSchema], default: [] },
  },
  { _id: false },
)

// Cupom usado (guarda o código e o tipo, mesmo que o cupom seja excluído)
const usedCouponSchema = new mongoose.Schema(
  {
    cupom: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon' },
    codigo: String,
    tipo: String,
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
      // Vazio só nos pedidos lançados pela loja
      telefone: { type: String, default: '' },
    },
    tipoEntrega: { type: String, enum: DELIVERY_TYPES, default: 'entrega' },
    // Vazio quando o cliente retira no local (o controller exige na entrega)
    endereco: {
      rua: { type: String, default: '' },
      numero: { type: String, default: '' },
      bairro: { type: String, default: '' },
      complemento: { type: String, default: '' },
      referencia: { type: String, default: '' },
    },
    itens: { type: [itemSchema], required: true },
    subtotal: { type: Number, required: true },
    cupom: { type: usedCouponSchema, default: null },
    // Desconto do cupom nos produtos, em reais
    desconto: { type: Number, default: 0 },
    // Taxa cobrada (zero quando o cupom é de frete grátis)
    taxaEntrega: { type: Number, required: true },
    total: { type: Number, required: true },
    pagamento: { type: String, enum: PAYMENTS, required: true },
    pago: { type: Boolean, default: false },
    // Pagou uma parte: quanto já pagou (só vale com "pago" desmarcado)
    valorPago: { type: Number, default: 0 },
    // Dinheiro: valor que o cliente vai entregar (vazio = não precisa de troco)
    trocoPara: { type: Number, default: null },
    status: { type: String, enum: STATUSES, default: 'novo' },
    // Pedido aceito esperando o computador da impressora imprimir
    naFilaDeImpressao: { type: Boolean, default: false },
    aceitoEm: { type: Date, default: null },
    observacao: { type: String, default: '' },
    // Quantas vezes a loja editou o pedido
    edicoes: { type: Number, default: 0 },
    // Entrega agendada (vazio = o quanto antes)
    agendamento: { type: Date, default: null },
  },
  { timestamps: true },
)

// Deixam rápidos o histórico do cliente e os filtros do painel
orderSchema.index({ usuario: 1, numero: -1 })
orderSchema.index({ createdAt: -1 })
orderSchema.index({ agendamento: 1 })
orderSchema.index({ 'cliente.telefone': 1 })
orderSchema.index({ status: 1 })
orderSchema.index(
  { naFilaDeImpressao: 1 },
  { partialFilterExpression: { naFilaDeImpressao: true } },
)

export default mongoose.model('Order', orderSchema)