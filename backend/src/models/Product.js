import mongoose from 'mongoose'
import { normalizeText } from '../utils/text.js'
import { COMPLEMENT_TYPES } from '../utils/complements.js'

export const TAGS = ['', 'Novidade', 'Mais pedido', 'Destaque']

// Regras do combo. Produto comum não tem este campo (fica null).
const comboSchema = new mongoose.Schema(
  {
    // Quantos itens o cliente escolhe. Exemplo: combo de 5 cookies
    quantidade: { type: Number, required: true },
    // Máximo de itens do mesmo sabor. 0 = sem limite
    maxPorSabor: { type: Number, default: 0 },
    // Produtos que o cliente pode escolher
    produtos: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
  },
  { _id: false },
)

// Grupo de complementos (as regras estão em utils/complements.js)
const complementSchema = new mongoose.Schema({
  nome: { type: String, required: true },
  tipo: { type: String, enum: COMPLEMENT_TYPES, required: true },
  obrigatorio: { type: Boolean, default: false },
  variasOpcoes: { type: Boolean, default: false },
  opcoes: [
    {
      nome: { type: String, required: true },
      preco: { type: Number, default: 0 },
    },
  ],
})

// Produto: cada produto pertence a UMA categoria (campo "categoria").
const productSchema = new mongoose.Schema(
  {
    nome: {
      type: String,
      required: [true, 'Informe o nome do produto.'],
      trim: true,
      minlength: [3, 'O nome deve ter pelo menos 3 caracteres.'],
      maxlength: [80, 'O nome deve ter no máximo 80 caracteres.'],
    },
    descricao: {
      type: String,
      required: [true, 'Informe a descrição do produto.'],
      trim: true,
      minlength: [10, 'A descrição deve ter pelo menos 10 caracteres.'],
      maxlength: [300, 'A descrição deve ter no máximo 300 caracteres.'],
    },
    preco: {
      type: Number,
      required: [true, 'Informe o preço.'],
      min: [0.01, 'O preço deve ser maior que zero.'],
      max: [9999.99, 'O preço deve ser de no máximo R$ 9.999,99.'],
    },
    precoPromocional: { type: Number, default: null },
    imagem: {
      type: String,
      default: '',
      maxlength: [800000, 'A imagem é muito grande. Envie uma imagem menor.'],
      match: [
        /^(data:image\/(jpeg|png|webp);base64,|https?:\/\/)/,
        'A imagem deve ser um arquivo JPG, PNG ou WebP, ou um link http(s).',
      ],
    },
    categoria: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Selecione uma categoria.'],
    },
    etiqueta: {
      type: String,
      enum: { values: TAGS, message: 'Selecione uma etiqueta válida.' },
      default: '',
    },
    disponivel: { type: Boolean, default: true },
    // Sob encomenda: só pode ser comprado com agendamento
    porEncomenda: { type: Boolean, default: false },
    // Antecedência mínima do agendamento, em horas (1 a 720)
    antecedenciaHoras: { type: Number, default: 0 },
    combo: { type: comboSchema, default: null },
    complementos: { type: [complementSchema], default: [] },
    // Posição na loja, escolhida em "Organizar" no painel
    ordem: { type: Number },
    busca: { type: String, select: false },
  },
  { timestamps: true },
)

productSchema.pre('validate', function () {
  this.busca = normalizeText(`${this.nome ?? ''} ${this.descricao ?? ''}`)

  // Com tamanhos, o preço do produto é o do tamanho mais barato
  const sizes = this.complementos.find((group) => group.tipo === 'tamanho')
  if (sizes) {
    this.preco = Math.min(...sizes.opcoes.map((option) => option.preco))
    this.precoPromocional = null
  }

  const promo = this.precoPromocional
  if (
    promo !== null &&
    promo !== undefined &&
    this.preco !== undefined &&
    !(promo > 0 && promo < this.preco)
  ) {
    this.invalidate(
      'precoPromocional',
      'O preço promocional deve ser maior que zero e menor que o preço original.',
    )
  }

  // Sob encomenda exige a antecedência; fora disso, ela fica zerada
  if (this.porEncomenda) {
    const hours = this.antecedenciaHoras
    if (!Number.isInteger(hours) || hours < 1 || hours > 720) {
      this.invalidate(
        'antecedenciaHoras',
        'Informe a antecedência mínima em horas, de 1 a 720.',
      )
    }
  } else {
    this.antecedenciaHoras = 0
  }
})

// Nome único (ignora maiúsculas e acentos). Duplicado = erro 409.
productSchema.index(
  { nome: 1 },
  { unique: true, collation: { locale: 'pt', strength: 1 } },
)

export default mongoose.model('Product', productSchema)