import { request } from './api.js'
import { getSessionUser, saveSession, clearSession } from './session.js'

export function getStoredUser() {
  return getSessionUser()
}

export async function login(email, senha) {
  const data = await request('/auth/login', {
    method: 'POST',
    body: { email, senha },
  })
  saveSession(data.token, data.user)
  return data.user
}

export async function register(nome, email, senha) {
  const data = await request('/auth/register', {
    method: 'POST',
    body: { nome, email, senha },
  })
  saveSession(data.token, data.user)
  return data.user
}

export async function changePassword(senhaAtual, novaSenha) {
  const data = await request('/auth/senha', {
    method: 'PUT',
    body: { senhaAtual, novaSenha },
  })
  saveSession(data.token, data.user)
  return data.user
}

export function logout() {
  clearSession()
}