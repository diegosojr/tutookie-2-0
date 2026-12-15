import { httpError } from '../utils/httpError.js'

// Limita quantas vezes o mesmo endereço pode repetir uma ação, para evitar
// pedidos e cadastros em massa. Fica na memória e só vale na loja publicada.
export function rateLimit({ max, minutes, message }) {
  const visits = new Map() // endereço -> { count, expiresAt }

  return (req, res, next) => {
    if (process.env.NODE_ENV !== 'production') return next()

    const now = Date.now()
    if (visits.size > 5000) {
      for (const [key, entry] of visits) {
        if (entry.expiresAt <= now) visits.delete(key)
      }
    }

    const key = req.ip
    const current = visits.get(key)
    const entry =
      current && current.expiresAt > now
        ? current
        : { count: 0, expiresAt: now + minutes * 60000 }
    entry.count += 1
    visits.set(key, entry)

    if (entry.count > max) throw httpError(429, message)
    next()
  }
}
