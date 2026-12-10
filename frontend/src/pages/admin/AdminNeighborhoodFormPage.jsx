import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { listNeighborhoods } from '../../services/orderService.js'
import {
  createNeighborhood,
  updateNeighborhood,
} from '../../services/adminService.js'
import StatusMessage from '../../components/StatusMessage.jsx'

const FIELD_ORDER = ['nome', 'taxa']

// As regras (nome obrigatório, taxa válida, nome repetido) vêm da API,
// e as mensagens dela aparecem em cada campo.
function NeighborhoodForm({ neighborhood, onSubmit, submitLabel }) {
  const [values, setValues] = useState({
    nome: neighborhood?.nome ?? '',
    taxa: neighborhood ? neighborhood.taxa.toFixed(2).replace('.', ',') : '',
    ativo: neighborhood?.ativo ?? true,
  })
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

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
      await onSubmit(values)
    } catch (error) {
      const fieldErrors = error.errors ?? {}
      setErrors(fieldErrors)
      setSubmitError(error.message)
      const first = FIELD_ORDER.find((name) => fieldErrors[name])
      if (first) document.getElementById(`bairro-${first}`)?.focus()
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

      <div className="field">
        <label htmlFor="bairro-nome">
          Nome do bairro <span aria-hidden="true">*</span>
        </label>
        <input
          id="bairro-nome"
          name="nome"
          type="text"
          value={values.nome}
          onChange={handleChange}
          aria-required="true"
          aria-invalid={errors.nome ? 'true' : undefined}
          aria-describedby={errors.nome ? 'bairro-nome-error' : undefined}
        />
        {errors.nome && (
          <p className="field__error" id="bairro-nome-error">
            {errors.nome}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor="bairro-taxa">
          Taxa de entrega (R$) <span aria-hidden="true">*</span>
        </label>
        <input
          id="bairro-taxa"
          name="taxa"
          type="text"
          inputMode="decimal"
          value={values.taxa}
          onChange={handleChange}
          aria-required="true"
          aria-invalid={errors.taxa ? 'true' : undefined}
          aria-describedby={
            errors.taxa ? 'bairro-taxa-error' : 'bairro-taxa-hint'
          }
        />
        <p className="field__hint" id="bairro-taxa-hint">
          Use vírgula ou ponto. Exemplo: 6,50. Digite 0 para entrega grátis.
        </p>
        {errors.taxa && (
          <p className="field__error" id="bairro-taxa-error">
            {errors.taxa}
          </p>
        )}
      </div>

      <div className="field field--check">
        <input
          id="bairro-ativo"
          type="checkbox"
          checked={values.ativo}
          onChange={(event) =>
            setValues((current) => ({ ...current, ativo: event.target.checked }))
          }
        />
        <label htmlFor="bairro-ativo">
          Bairro atendido (aparece para o cliente)
        </label>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? 'Salvando...' : submitLabel}
        </button>
        <Link to="/admin/bairros" className="btn btn--secondary">
          Cancelar
        </Link>
      </div>
    </form>
  )
}

// Serve para as duas rotas:
// /admin/bairros/novo (cadastro) e /admin/bairros/:id/editar (edição).
function AdminNeighborhoodFormPage() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()

  const fetchNeighborhoods = useCallback(
    () => (isEditing ? listNeighborhoods() : Promise.resolve([])),
    [isEditing],
  )
  const neighborhoods = useAsyncData(fetchNeighborhoods)

  async function handleSubmit(values) {
    const data = { nome: values.nome, taxa: values.taxa, ativo: values.ativo }

    if (isEditing) await updateNeighborhood(id, data)
    else await createNeighborhood(data)

    navigate('/admin/bairros', {
      state: {
        feedback: {
          type: 'success',
          text: `Bairro "${values.nome.trim()}" ${isEditing ? 'atualizado' : 'cadastrado'} com sucesso.`,
        },
      },
    })
  }

  let content

  if (neighborhoods.status === 'loading') {
    content = <StatusMessage type="loading" title="Carregando formulário..." />
  } else if (neighborhoods.status === 'error') {
    content = (
      <StatusMessage
        type="error"
        title="Não foi possível carregar o bairro"
        message={neighborhoods.error.message}
        onRetry={neighborhoods.reload}
      />
    )
  } else {
    const current = isEditing
      ? neighborhoods.data.find((n) => n.id === id)
      : null

    if (isEditing && !current) {
      content = (
        <StatusMessage
          type="empty"
          title="Bairro não encontrado"
          message="Esse bairro não existe ou já foi excluído."
        >
          <Link to="/admin/bairros" className="btn">
            Voltar para a lista
          </Link>
        </StatusMessage>
      )
    } else {
      content = (
        <NeighborhoodForm
          key={id ?? 'novo'}
          neighborhood={current}
          onSubmit={handleSubmit}
          submitLabel={isEditing ? 'Salvar alterações' : 'Cadastrar bairro'}
        />
      )
    }
  }

  return (
    <section className="form-page">
      <h1>{isEditing ? 'Editar bairro' : 'Novo bairro'}</h1>
      {content}
    </section>
  )
}

export default AdminNeighborhoodFormPage