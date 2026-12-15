import mongoose from 'mongoose'

// Categoria: uma categoria contém vários produtos.
const categorySchema = new mongoose.Schema(
  {
    nome: {
      type: String,
      required: [true, 'Informe o nome da categoria.'],
      trim: true,
      minlength: [2, 'O nome da categoria deve ter pelo menos 2 caracteres.'],
      maxlength: [60, 'O nome da categoria deve ter no máximo 60 caracteres.'],
    },
    descricao: {
      type: String,
      trim: true,
      default: '',
      maxlength: [200, 'A descrição deve ter no máximo 200 caracteres.'],
    },
    // Posição na loja, escolhida em "Organizar" no painel
    ordem: { type: Number },
  },
  { timestamps: true },
)

// Nome único (ignora maiúsculas e acentos). Duplicado = erro 409.
categorySchema.index(
  { nome: 1 },
  { unique: true, collation: { locale: 'pt', strength: 1 } },
)

export default mongoose.model('Category', categorySchema)