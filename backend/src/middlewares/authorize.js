import { httpError } from '../utils/httpError.js'

// Exige um perfil específico. Exemplo: authorize('admin')
export default function authorize(...perfis) {
  return (req, res, next) => {
    if (!req.user || !perfis.includes(req.user.perfil)) {
      return next(
        httpError(403, 'Você não tem permissão para realizar esta ação.'),
      )
    }
    next()
  }
}