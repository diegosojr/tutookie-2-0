const TOKEN_KEY = 'tutookie:token'
const USER_KEY = 'tutookie:user'

export const UNAUTHORIZED_EVENT = 'tutookie:unauthorized'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function getSessionUser() {
  if (!getToken()) return null
  try {
    return JSON.parse(localStorage.getItem(USER_KEY))
  } catch {
    return null
  }
}

export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}