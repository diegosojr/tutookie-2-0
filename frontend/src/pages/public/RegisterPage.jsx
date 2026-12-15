import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { useAuth } from '../../hooks/useAuth.js'

const FIELD_ORDER = ['nome', 'email', 'senha', 'confirmar']

function RegisterPage() {
  const { user, register } = useAuth()
  const navigate = useNavigate()

  const [values, setValues] = useState({
    nome: '',
    email: '',
    senha: '',
    confirmar: '',
  })
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/" replace />

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setSubmitError('')
  }

  function focusFirst(fieldErrors) {
    const first = FIELD_ORDER.find((name) => fieldErrors[name])
    if (first) document.getElementById(`cadastro-${first}`)?.focus()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitError('')
    setErrors({})

    if (values.senha !== values.confirmar) {
      const fieldErrors = { confirmar: 'As senhas não coincidem.' }
      setErrors(fieldErrors)
      focusFirst(fieldErrors)
      return
    }

    setSubmitting(true)
    try {
      await register(values.nome, values.email, values.senha)
      navigate('/', { replace: true })
    } catch (error) {
      const fieldErrors = error.errors ?? {}
      setErrors(fieldErrors)
      setSubmitError(error.message)
      focusFirst(fieldErrors)
      setSubmitting(false)
    }
  }

  const fields = [
    { name: 'nome', label: 'Nome', type: 'text', autoComplete: 'name' },
    { name: 'email', label: 'E-mail', type: 'email', autoComplete: 'email' },
    { name: 'senha', label: 'Senha', type: 'password', autoComplete: 'new-password' },
    { name: 'confirmar', label: 'Confirmar senha', type: 'password', autoComplete: 'new-password' },
  ]

  return (
    <section className="auth-card">
      <h1 className="auth-card__title">Criar conta</h1>
      <p className="auth-card__lead">Cadastre-se para fazer parte da Tutookie.</p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {submitError && (
          <p className="form-alert" role="alert">
            {submitError}
          </p>
        )}

        {fields.map((field) => (
          <div className="field" key={field.name}>
            <label htmlFor={`cadastro-${field.name}`}>{field.label}</label>
            <input
              id={`cadastro-${field.name}`}
              name={field.name}
              type={field.type}
              autoComplete={field.autoComplete}
              value={values[field.name]}
              onChange={handleChange}
              aria-invalid={errors[field.name] ? 'true' : undefined}
              aria-describedby={
                errors[field.name] ? `cadastro-${field.name}-error` : undefined
              }
            />
            {errors[field.name] && (
              <p className="field__error" id={`cadastro-${field.name}-error`}>
                {errors[field.name]}
              </p>
            )}
          </div>
        ))}

        <p className="field__hint">
          Ao criar a conta, seus dados são usados como explica a nossa{' '}
          <Link to="/privacidade">política de privacidade</Link>.
        </p>
        <button type="submit" className="btn btn--block" disabled={submitting}>
          {submitting ? 'Criando conta...' : 'Criar conta'}
        </button>
      </form>

      <p className="auth-card__note">
        Já tem conta? <Link to="/login">Faça seu login</Link>
      </p>
    </section>
  )
}

export default RegisterPage