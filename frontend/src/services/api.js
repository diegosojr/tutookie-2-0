import { getDemoFlags } from './demoFlags.js'
import { getToken, clearSession, UNAUTHORIZED_EVENT } from './session.js'

// Endereço da API. Em desenvolvimento é o servidor local (porta 3000); na loja
// publicada é o mesmo endereço do site.
const API_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:3000' : '')

// Erro vindo da API: guarda o código HTTP e as mensagens por campo.
export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

// Lê o JSON da resposta. Se não houver corpo, devolve null.
async function readJson(response) {
  try {
    return await response.json()
  } catch {
    return null
  }
}

// Faz uma chamada à API e devolve o JSON (ou lança um ApiError).
// Com as: 'blob', devolve um arquivo (usado para baixar a planilha).
export async function request(path, { method = 'GET', body, as = 'json' } = {}) {
  // Demonstração: o interruptor "Simular erro" derruba as consultas (GET)
  if (method === 'GET' && getDemoFlags().error) {
    throw new ApiError('Não foi possível carregar os dados. Tente novamente.', 0)
  }

  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(
      'Não foi possível conectar ao servidor. Verifique se a API está ligada.',
      0,
    )
  }

  if (response.status === 204) return null
  if (as === 'blob' && response.ok) return response.blob()

  const data = await readJson(response)

  if (!response.ok) {
    // Sessão expirada: limpa o login e avisa o resto do site
    if (response.status === 401 && token) {
      clearSession()
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }
    throw new ApiError(
      data?.message || 'Ocorreu um erro. Tente novamente.',
      response.status,
      data?.errors,
    )
  }

  return data
}