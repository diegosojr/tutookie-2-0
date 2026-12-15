import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './AuthContext.js'
import * as authService from '../services/authService.js'
import { UNAUTHORIZED_EVENT } from '../services/session.js'

// de login, cadastro e logout para qualquer componente.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => authService.getStoredUser())

  useEffect(() => {
    const handleUnauthorized = () => setUser(null)
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
    return () =>
      window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
  }, [])

  const login = useCallback(async (email, senha) => {
    const loggedUser = await authService.login(email, senha)
    setUser(loggedUser)
    return loggedUser
  }, [])

  const register = useCallback(async (nome, email, senha) => {
    const newUser = await authService.register(nome, email, senha)
    setUser(newUser)
    return newUser
  }, [])

  const changePassword = useCallback(async (senhaAtual, novaSenha) => {
    setUser(await authService.changePassword(senhaAtual, novaSenha))
  }, [])

  const logout = useCallback(() => {
    authService.logout()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin: user?.perfil === 'admin',
      login,
      register,
      changePassword,
      logout,
    }),
    [user, login, register, changePassword, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}