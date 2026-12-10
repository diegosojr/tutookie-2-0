import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import {
  getCategoryById,
  createCategory,
  updateCategory,
} from '../../services/productService.js'
import StatusMessage from '../../components/StatusMessage.jsx'

const FIELD_ORDER = ['nome', 'descricao']

// Formulário de categoria. As regras (nome obrigatório, nome repetido etc.)
// são conferidas pela API, e as mensagens dela aparecem em cada campo.
function CategoryForm({ category, onSubmit, submitLabel }) {
  const [values, setValues] = useState({
    nome: category?.nome ?? '',
    descricao: category?.descricao ?? '',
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
      if (first) document.getElementById(`categoria-${first}`)?.focus()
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
        <label htmlFor="categoria-nome">
          Nome <span aria-hidden="true">*</span>
        </label>
        <input
          id="categoria-nome"
          name="nome"
          type="text"
          value={values.nome}
          onChange={handleChange}
          aria-required="true"
          aria-invalid={errors.nome ? 'true' : undefined}
          aria-describedby={errors.nome ? 'categoria-nome-error' : undefined}
        />
        {errors.nome && (
          <p className="field__error" id="categoria-nome-error">
            {errors.nome}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor="categoria-descricao">Descrição</label>
        <textarea
          id="categoria-descricao"
          name="descricao"
          value={values.descricao}
          onChange={handleChange}
          aria-invalid={errors.descricao ? 'true' : undefined}
          aria-describedby={
            errors.descricao ? 'categoria-descricao-error' : undefined
          }
        />
        {errors.descricao && (
          <p className="field__error" id="categoria-descricao-error">
            {errors.descricao}
          </p>
        )}
      </div>

      <div className="form-actions">
        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? 'Salvando...' : submitLabel}
        </button>
        <Link to="/admin/categorias" className="btn btn--secondary">
          Cancelar
        </Link>
      </div>
    </form>
  )
}

// Serve para as duas rotas:
// /admin/categorias/nova (cadastro) e /admin/categorias/:id/editar (edição).
function AdminCategoryFormPage() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()

  const fetchCategory = useCallback(
    () => (isEditing ? getCategoryById(id) : Promise.resolve(null)),
    [id, isEditing],
  )
  const category = useAsyncData(fetchCategory)

  async function handleSubmit(values) {
    if (isEditing) await updateCategory(id, values)
    else await createCategory(values)

    navigate('/admin/categorias', {
      state: {
        feedback: {
          type: 'success',
          text: `Categoria "${values.nome.trim()}" ${isEditing ? 'atualizada' : 'cadastrada'} com sucesso.`,
        },
      },
    })
  }

  let content

  if (category.status === 'loading') {
    content = <StatusMessage type="loading" title="Carregando formulário..." />
  } else if (category.status === 'error') {
    content = (
      <StatusMessage
        type="error"
        title="Não foi possível carregar a categoria"
        message={category.error.message}
        onRetry={category.reload}
      />
    )
  } else if (isEditing && category.data === null) {
    content = (
      <StatusMessage
        type="empty"
        title="Categoria não encontrada"
        message="Essa categoria não existe ou já foi excluída."
      >
        <Link to="/admin/categorias" className="btn">
          Voltar para a lista
        </Link>
      </StatusMessage>
    )
  } else {
    content = (
      <CategoryForm
        key={id ?? 'nova'}
        category={category.data}
        onSubmit={handleSubmit}
        submitLabel={isEditing ? 'Salvar alterações' : 'Cadastrar categoria'}
      />
    )
  }

  return (
    <section className="form-page">
      <h1>{isEditing ? 'Editar categoria' : 'Nova categoria'}</h1>
      {content}
    </section>
  )
}

export default AdminCategoryFormPage