import mongoose from 'mongoose'

// Usuário: perfil "admin" ou "cliente".
const userSchema = new mongoose.Schema(
  {
    nome: {
      type: String,
      required: [true, 'Informe seu nome.'],
      trim: true,
      minlength: [2, 'O nome deve ter pelo menos 2 caracteres.'],
      maxlength: [80, 'O nome deve ter no máximo 80 caracteres.'],
    },
    email: {
      type: String,
      required: [true, 'Informe seu e-mail.'],
      trim: true,
      lowercase: true,
      unique: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Digite um e-mail válido.'],
    },
    // Guarda a senha já EMBARALHADA (hash). "select: false" = não vem nas consultas.
    senha: { type: String, required: true, select: false },
    perfil: {
      type: String,
      enum: { values: ['admin', 'cliente'], message: 'Perfil inválido.' },
      default: 'cliente',
    },
    // Aumenta quando a senha muda: os logins antigos deixam de valer
    versaoSessao: { type: Number, default: 0 },
  },
  { timestamps: true },
)

export default mongoose.model('User', userSchema)