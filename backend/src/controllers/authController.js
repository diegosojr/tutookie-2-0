import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import { httpError } from '../utils/httpError.js'
import { toUser } from '../utils/serializers.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function signToken(user) {
  return jwt.sign(
    { sub: String(user._id), perfil: user.perfil },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
  )
}

export async function register(req, res) {
  const { nome = '', email = '', senha = '' } = req.body ?? {}
  const errors = {}

  if (!String(nome).trim()) errors.nome = 'Informe seu nome.'
  else if (String(nome).trim().length < 2)
    errors.nome = 'O nome deve ter pelo menos 2 caracteres.'

  if (!String(email).trim()) errors.email = 'Informe seu e-mail.'
  else if (!EMAIL_PATTERN.test(String(email).trim()))
    errors.email = 'Digite um e-mail válido, como nome@exemplo.com.'

  if (!senha) errors.senha = 'Informe uma senha.'
  else if (String(senha).length < 6)
    errors.senha = 'A senha deve ter pelo menos 6 caracteres.'
  else if (String(senha).length > 72)
    errors.senha = 'A senha deve ter no máximo 72 caracteres.'

  if (Object.keys(errors).length > 0) {
    throw httpError(400, 'Dados inválidos. Corrija os campos indicados.', errors)
  }

  const emailNormalized = String(email).trim().toLowerCase()
  const exists = await User.findOne({ email: emailNormalized })
  if (exists) {
    throw httpError(409, 'Este e-mail já está cadastrado.', {
      email: 'Este e-mail já está cadastrado.',
    })
  }

  const hash = await bcrypt.hash(String(senha), 10)
  const user = await User.create({
    nome,
    email: emailNormalized,
    senha: hash,
    perfil: 'cliente',
  })

  res.status(201).json({ token: signToken(user), user: toUser(user) })
}

export async function login(req, res) {
  const { email = '', senha = '' } = req.body ?? {}
  const errors = {}

  if (!String(email).trim()) errors.email = 'Informe seu e-mail.'
  else if (!EMAIL_PATTERN.test(String(email).trim()))
    errors.email = 'Digite um e-mail válido, como nome@exemplo.com.'

  if (!senha) errors.senha = 'Informe sua senha.'

  if (Object.keys(errors).length > 0) {
    throw httpError(400, 'Dados inválidos. Corrija os campos indicados.', errors)
  }

  const user = await User.findOne({
    email: String(email).trim().toLowerCase(),
  }).select('+senha')

  const passwordOk = user && (await bcrypt.compare(String(senha), user.senha))
  if (!passwordOk) {
    throw httpError(401, 'E-mail ou senha incorretos.')
  }

  res.json({ token: signToken(user), user: toUser(user) })
}

export async function me(req, res) {
  res.json({ user: toUser(req.user) })
}