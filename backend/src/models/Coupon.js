import mongoose from 'mongoose'

export const COUPON_TYPES = ['porcentagem', 'valor', 'frete_gratis']
export const COUPON_SCOPES = ['todos', 'categorias', 'produtos']

// Cupom de desconto. As regras são conferidas no couponController.
const couponSchema = new mongoose.Schema(
  {
    // O que o cliente digita, sempre em maiúsculas. Exemplo: NATAL10
    codigo: { type: String, required: true, unique: true },
    tipo: { type: String, enum: COUPON_TYPES, required: true },
    // Porcentagem (até 100) ou valor em reais. Frete grátis = 0.
    valor: { type: Number, default: 0 },
    // Onde o desconto vale: site todo, categorias ou produtos escolhidos
    escopo: { type: String, enum: COUPON_SCOPES, default: 'todos' },
    categorias: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
    produtos: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    pedidoMinimo: { type: Number, default: 0 },
    // Último dia de validade (AAAA-MM-DD). Vazio = não vence.
    validoAte: { type: String, default: '' },
    // Vazio = sem limite
    limiteUsos: { type: Number, default: null },
    usos: { type: Number, default: 0 },
    ativo: { type: Boolean, default: true },
  },
  { timestamps: true },
)

export default mongoose.model('Coupon', couponSchema)
