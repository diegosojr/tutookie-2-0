import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../../hooks/useAuth.js'

const FIELD_ORDER = ['email', 'senha']

function LoginPage() {
  const { user, login, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [values, setValues] = useState({ email: '', senha: '' })
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) {
    return (
      <section className="auth-card">
        <h1>Sua conta</h1>
        <p>
          Você entrou como <strong>{user.nome}</strong> (
          {user.perfil === 'admin' ? 'administrador' : 'cliente'}).
        </p>
        <div className="auth-card__actions">
          {user.perfil === 'admin' && (
            <Link to="/admin" className="btn">
              Ir para o painel
            </Link>
          )}
          <Link to="/meus-pedidos" className="btn">
            Meus pedidos
          </Link>
          <Link to="/produtos" className="btn btn--secondary">
            Ver produtos
          </Link>
          <Link to="/alterar-senha" className="btn btn--secondary">
            Alterar senha
          </Link>
          <button type="button" className="btn btn--secondary" onClick={logout}>
            Sair
          </button>
        </div>
      </section>
    )
  }

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setSubmitError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitError('')
    setErrors({})
    setSubmitting(true)

    try {
    
      const loggedUser = await login(values.email, values.senha)
      const from = location.state?.from
      navigate(from ?? (loggedUser.perfil === 'admin' ? '/admin' : '/'), {
        replace: true,
      })
    } catch (error) {
      const fieldErrors = error.errors ?? {}
      setErrors(fieldErrors)
      setSubmitError(error.message)
      const first = FIELD_ORDER.find((name) => fieldErrors[name])
      if (first) document.getElementById(`login-${first}`)?.focus()
      setSubmitting(false)
    }
  }

  return (
    <section className="auth-card">
      <h1 className="auth-card__title">Faça seu login</h1>
      <p className="auth-card__lead">Informe seu e-mail e sua senha.</p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {submitError && (
          <p className="form-alert" role="alert">
            {submitError}
          </p>
        )}

        <div className="field">
          <label htmlFor="login-email">E-mail</label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="username"
            value={values.email}
            onChange={handleChange}
            aria-invalid={errors.email ? 'true' : undefined}
            aria-describedby={errors.email ? 'login-email-error' : undefined}
          />
          {errors.email && (
            <p className="field__error" id="login-email-error">
              {errors.email}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="login-senha">Senha</label>
          <input
            id="login-senha"
            name="senha"
            type="password"
            autoComplete="current-password"
            value={values.senha}
            onChange={handleChange}
            aria-invalid={errors.senha ? 'true' : undefined}
            aria-describedby={errors.senha ? 'login-senha-error' : undefined}
          />
          {errors.senha && (
            <p className="field__error" id="login-senha-error">
              {errors.senha}
            </p>
          )}
        </div>

        <button type="submit" className="btn btn--block" disabled={submitting}>
          {submitting ? 'Entrando...' : 'Entrar'}
        </button>
      </form>

      <p className="auth-divider">
        <span>ou</span>
      </p>

      <Link to="/cadastro" className="btn btn--secondary btn--block">
        Criar conta
      </Link>
    </section>
  )
}

export default LoginPage