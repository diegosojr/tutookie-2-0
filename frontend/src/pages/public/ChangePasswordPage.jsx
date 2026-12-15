import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'

const FIELDS = [
  { name: 'senhaAtual', label: 'Senha atual', autoComplete: 'current-password' },
  { name: 'novaSenha', label: 'Nova senha', autoComplete: 'new-password' },
  {
    name: 'confirmar',
    label: 'Repita a nova senha',
    autoComplete: 'new-password',
  },
]
const EMPTY = { senhaAtual: '', novaSenha: '', confirmar: '' }

// Usada pelo cliente (/alterar-senha) e pelo painel (/admin/senha).
function ChangePasswordPage() {
  const { changePassword } = useAuth()
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [success, setSuccess] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setSubmitError('')
    setSuccess(false)
  }

  function showErrors(fieldErrors) {
    setErrors(fieldErrors)
    const first = FIELDS.find(({ name }) => fieldErrors[name])
    if (first) document.getElementById(`senha-${first.name}`)?.focus()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitError('')
    setSuccess(false)
    if (values.novaSenha !== values.confirmar) {
      showErrors({ confirmar: 'As senhas não são iguais.' })
      return
    }

    setSubmitting(true)
    try {
      await changePassword(values.senhaAtual, values.novaSenha)
      setValues(EMPTY)
      setErrors({})
      setSuccess(true)
    } catch (error) {
      setSubmitError(error.errors ? '' : error.message)
      showErrors(error.errors ?? {})
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="auth-card">
      <h1>Alterar senha</h1>
      <p>
        Use pelo menos 8 caracteres. Os outros aparelhos ligados nesta conta vão
        precisar entrar de novo.
      </p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {submitError && (
          <p className="form-alert" role="alert">
            {submitError}
          </p>
        )}
        {success && (
          <p className="form-alert form-alert--success" role="status">
            Senha alterada.
          </p>
        )}

        {FIELDS.map(({ name, label, autoComplete }) => (
          <div key={name} className="field">
            <label htmlFor={`senha-${name}`}>{label}</label>
            <input
              id={`senha-${name}`}
              name={name}
              type="password"
              autoComplete={autoComplete}
              value={values[name]}
              onChange={handleChange}
              aria-invalid={errors[name] ? 'true' : undefined}
              aria-describedby={errors[name] ? `senha-${name}-error` : undefined}
            />
            {errors[name] && (
              <p className="field__error" id={`senha-${name}-error`}>
                {errors[name]}
              </p>
            )}
          </div>
        ))}

        <button type="submit" className="btn btn--block" disabled={submitting}>
          {submitting ? 'Salvando...' : 'Salvar nova senha'}
        </button>
      </form>
    </section>
  )
}

export default ChangePasswordPage
