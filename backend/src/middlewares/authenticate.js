import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import asyncHandler from '../utils/asyncHandler.js'
import { httpError } from '../utils/httpError.js'

// Exige que o usuário esteja logado: o token vem no cabeçalho
// "Authorization: Bearer <token>".
export default asyncHandler(async (req, res, next) => {
  const [type, token] = (req.headers.authorization ?? '').split(' ')

  if (type !== 'Bearer' || !token) {
    throw httpError(401, 'Faça login para continuar.')
  }

  let payload
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    throw httpError(401, 'Sessão inválida ou expirada. Faça login novamente.')
  }

  const user = await User.findById(payload.sub)
  if (!user) {
    throw httpError(401, 'Usuário não encontrado. Faça login novamente.')
  }

  // A senha mudou depois deste login
  if ((payload.versao ?? 0) !== (user.versaoSessao ?? 0)) {
    throw httpError(401, 'Sua senha mudou. Faça login novamente.')
  }

  req.user = user
  req.loginAt = payload.iat * 1000
  next()
})