import { httpError } from './httpError.js'

// Bloqueia tentativas repetidas de adivinhar a senha. Fica na memória:
// reiniciar a API zera a contagem.
const WINDOW_MS = 15 * 60 * 1000
const MAX_PER_ACCOUNT = 5 // mesma conta, mesmo endereço
const MAX_PER_ADDRESS = 30 // qualquer conta, mesmo endereço

const failures = new Map() // chave -> { count, expiresAt }

const accountKey = (ip, email) => `${ip}|${email}`

function read(key) {
  const entry = failures.get(key)
  if (entry && entry.expiresAt <= Date.now()) {
    failures.delete(key)
    return null
  }
  return entry ?? null
}

export function ensureNotBlocked(ip, email) {
  const blocked = [
    [read(accountKey(ip, email)), MAX_PER_ACCOUNT],
    [read(ip), MAX_PER_ADDRESS],
  ].find(([entry, max]) => entry && entry.count >= max)
  if (!blocked) return

  const minutes = Math.ceil((blocked[0].expiresAt - Date.now()) / 60000)
  throw httpError(
    429,
    `Muitas tentativas com a senha errada. Tente de novo em ${minutes} minuto(s).`,
  )
}

export function registerFailure(ip, email) {
  // Limpa o que já venceu, para a memória não crescer
  if (failures.size > 5000) for (const key of [...failures.keys()]) read(key)

  for (const key of [accountKey(ip, email), ip]) {
    const count = (read(key)?.count ?? 0) + 1
    failures.set(key, { count, expiresAt: Date.now() + WINDOW_MS })
  }
}

export function clearFailures(ip, email) {
  failures.delete(accountKey(ip, email))
}
