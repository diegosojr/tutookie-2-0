import bcrypt from 'bcryptjs'
import User from '../models/User.js'
import { httpError } from '../utils/httpError.js'
import { toUser } from '../utils/serializers.js'
import { signToken } from '../utils/token.js'
import { clearFailures, ensureNotBlocked, registerFailure } from '../utils/loginLimit.js'

// Senhas que aparecem no README: o painel pede para trocar
const KNOWN_PASSWORDS = ['admin123', 'cliente123']

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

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

  const emailNormalized = String(email).trim().toLowerCase()
  ensureNotBlocked(req.ip, emailNormalized)

  const user = await User.findOne({ email: emailNormalized }).select('+senha')

  const passwordOk = user && (await bcrypt.compare(String(senha), user.senha))
  if (!passwordOk) {
    registerFailure(req.ip, emailNormalized)
    throw httpError(401, 'E-mail ou senha incorretos.')
  }
  clearFailures(req.ip, emailNormalized)

  res.json({
    token: signToken(user),
    user: {
      ...toUser(user),
      ...(KNOWN_PASSWORDS.includes(String(senha)) ? { trocarSenha: true } : {}),
    },
  })
}

// PUT /api/auth/senha (logado). Os outros aparelhos precisam entrar de novo.
export async function changePassword(req, res) {
  const senhaAtual = String(req.body?.senhaAtual ?? '')
  const novaSenha = String(req.body?.novaSenha ?? '')
  const errors = {}

  if (!senhaAtual) errors.senhaAtual = 'Informe a senha atual.'
  if (!novaSenha) errors.novaSenha = 'Informe a nova senha.'
  else if (novaSenha.length < 8)
    errors.novaSenha = 'A nova senha deve ter pelo menos 8 caracteres.'
  else if (novaSenha.length > 72)
    errors.novaSenha = 'A nova senha deve ter no máximo 72 caracteres.'
  else if (novaSenha === senhaAtual || KNOWN_PASSWORDS.includes(novaSenha))
    errors.novaSenha = 'Escolha uma senha diferente da atual.'

  if (Object.keys(errors).length > 0) {
    throw httpError(400, 'Dados inválidos. Corrija os campos indicados.', errors)
  }

  ensureNotBlocked(req.ip, req.user.email)
  const user = await User.findById(req.user._id).select('+senha')
  if (!(await bcrypt.compare(senhaAtual, user.senha))) {
    registerFailure(req.ip, user.email)
    throw httpError(400, 'A senha atual está incorreta.', {
      senhaAtual: 'A senha atual está incorreta.',
    })
  }
  clearFailures(req.ip, user.email)

  user.senha = await bcrypt.hash(novaSenha, 10)
  user.versaoSessao = (user.versaoSessao ?? 0) + 1
  await user.save()
  res.json({ token: signToken(user), user: toUser(user) })
}

export async function me(req, res) {
  res.json({ user: toUser(req.user) })
}