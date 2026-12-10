import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import asyncHandler from '../utils/asyncHandler.js'

// Login OPCIONAL: se vier um token válido, guarda o usuário em req.user.
// Se não vier (ou for inválido), a requisição segue normalmente como visitante.
export default asyncHandler(async (req, res, next) => {
  const [type, token] = (req.headers.authorization ?? '').split(' ')

  if (type === 'Bearer' && token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET)
      req.user = await User.findById(payload.sub)
    } catch {
      req.user = null // token inválido: segue como visitante
    }
  }

  next()
})