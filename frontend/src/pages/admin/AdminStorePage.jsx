import { useState } from 'react'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { getStore } from '../../services/orderService.js'
import { updateStore } from '../../services/adminService.js'
import StatusMessage from '../../components/StatusMessage.jsx'

const FIELD_ORDER = ['whatsapp', 'pixChave', 'pixNome']

// As regras (WhatsApp com DDD, tamanhos) vêm da API.
function StoreForm({ store }) {
  const [values, setValues] = useState({
    whatsapp: store.whatsapp ?? '',
    pixChave: store.pixChave ?? '',
    pixNome: store.pixNome ?? '',
  })
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setSubmitError('')
    setSuccess('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setErrors({})
    setSubmitError('')
    setSuccess('')
    setSubmitting(true)

    try {
      const saved = await updateStore(values)
      setValues({
        whatsapp: saved.whatsapp,
        pixChave: saved.pixChave,
        pixNome: saved.pixNome,
      })
      setSuccess('Dados da loja salvos.')
    } catch (error) {
      const fieldErrors = error.errors ?? {}
      setErrors(fieldErrors)
      setSubmitError(error.message)
      const first = FIELD_ORDER.find((name) => fieldErrors[name])
      if (first) document.getElementById(`loja-${first}`)?.focus()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="product-form" onSubmit={handleSubmit} noValidate>
      {submitError && (
        <p className="form-alert" role="alert">
          {submitError}
        </p>
      )}
      {success && (
        <p className="form-alert form-alert--success" role="status">
          {success}
        </p>
      )}

      <div className="field">
        <label htmlFor="loja-whatsapp">WhatsApp da loja</label>
        <input
          id="loja-whatsapp"
          name="whatsapp"
          type="tel"
          inputMode="numeric"
          value={values.whatsapp}
          onChange={handleChange}
          aria-invalid={errors.whatsapp ? 'true' : undefined}
          aria-describedby={errors.whatsapp ? 'loja-whatsapp-error' : 'loja-whatsapp-hint'}
        />
        <p className="field__hint" id="loja-whatsapp-hint">
          Com código do país e DDD, só números. Exemplo: 5583999597702.
        </p>
        {errors.whatsapp && (
          <p className="field__error" id="loja-whatsapp-error">
            {errors.whatsapp}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor="loja-pixChave">Chave Pix</label>
        <input
          id="loja-pixChave"
          name="pixChave"
          type="text"
          value={values.pixChave}
          onChange={handleChange}
          aria-invalid={errors.pixChave ? 'true' : undefined}
          aria-describedby={errors.pixChave ? 'loja-pixChave-error' : 'loja-pixChave-hint'}
        />
        <p className="field__hint" id="loja-pixChave-hint">
          É a chave que o cliente copia no pop-up de pagamento.
        </p>
        {errors.pixChave && (
          <p className="field__error" id="loja-pixChave-error">
            {errors.pixChave}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor="loja-pixNome">Nome de quem recebe o Pix</label>
        <input
          id="loja-pixNome"
          name="pixNome"
          type="text"
          value={values.pixNome}
          onChange={handleChange}
          aria-invalid={errors.pixNome ? 'true' : undefined}
          aria-describedby={errors.pixNome ? 'loja-pixNome-error' : undefined}
        />
        {errors.pixNome && (
          <p className="field__error" id="loja-pixNome-error">
            {errors.pixNome}
          </p>
        )}
      </div>

      <div className="form-actions">
        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? 'Salvando...' : 'Salvar'}
        </button>
      </div>
    </form>
  )
}

function AdminStorePage() {
  const store = useAsyncData(getStore)

  let content

  if (store.status === 'loading') {
    content = <StatusMessage type="loading" title="Carregando dados da loja..." />
  } else if (store.status === 'error') {
    content = (
      <StatusMessage
        type="error"
        title="Não foi possível carregar os dados da loja"
        message={store.error.message}
        onRetry={store.reload}
      />
    )
  } else {
    content = <StoreForm store={store.data} />
  }

  return (
    <section className="form-page">
      <h1>Dados da loja</h1>
      <p>
        O WhatsApp recebe os pedidos dos clientes, e a chave Pix aparece no
        pop-up de pagamento.
      </p>
      {content}
    </section>
  )
}

export default AdminStorePage