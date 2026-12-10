import mongoose from 'mongoose'

// Bairro atendido pela entrega, com a taxa cobrada.
const neighborhoodSchema = new mongoose.Schema(
  {
    nome: {
      type: String,
      required: [true, 'Informe o nome do bairro.'],
      trim: true,
      minlength: [2, 'O nome do bairro deve ter pelo menos 2 caracteres.'],
      maxlength: [60, 'O nome do bairro deve ter no máximo 60 caracteres.'],
    },
    taxa: {
      type: Number,
      required: [true, 'Informe a taxa de entrega.'],
      min: [0, 'A taxa de entrega não pode ser negativa.'],
      max: [500, 'A taxa de entrega deve ser de no máximo R$ 500,00.'],
    },
    // Bairro desativado não aparece para o cliente na hora de comprar
    ativo: { type: Boolean, default: true },
  },
  { timestamps: true },
)

// Nome único (ignora maiúsculas e acentos). Duplicado = erro 409.
neighborhoodSchema.index(
  { nome: 1 },
  { unique: true, collation: { locale: 'pt', strength: 1 } },
)

export default mongoose.model('Neighborhood', neighborhoodSchema)