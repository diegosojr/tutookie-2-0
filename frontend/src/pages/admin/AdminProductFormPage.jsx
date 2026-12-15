import { useCallback, useRef } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import {
  getProductById,
  listCategories,
  createCategory,
  createProduct,
  updateProduct,
} from '../../services/productService.js'
import { listAllProducts } from '../../services/adminService.js'
import StatusMessage from '../../components/StatusMessage.jsx'
import ProductForm from '../../components/ProductForm.jsx'

// Opção que cria a categoria "Combos" junto com o primeiro combo
const NEW_CATEGORY = { id: 'nova-categoria', nome: 'Combos (criar agora)' }

const isCombosName = (category) => /\bcombos?\b/i.test(category.nome.trim())

// Serve para cadastrar e editar produtos (/admin/produtos) e, com "combo",
// também os combos (/admin/combos).
function AdminProductFormPage({ combo = false }) {
  const listPath = combo ? '/admin/combos' : '/admin/produtos'
  const noun = combo ? 'Combo' : 'Produto'
  const createdCategory = useRef(null)
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()

  // No cadastro não há produto para buscar
  const fetchProduct = useCallback(
    () => (isEditing ? getProductById(id) : Promise.resolve(null)),
    [id, isEditing],
  )
  const product = useAsyncData(fetchProduct)
  const fetchFormData = useCallback(
    () =>
      Promise.all([listCategories(), combo ? listAllProducts('simples') : null]),
    [combo],
  )
  const formData = useAsyncData(fetchFormData)

  async function handleSubmit(values) {
    const data = { ...values }
    if (data.categoriaId === NEW_CATEGORY.id) {
      // Se o combo der erro, a próxima tentativa usa a categoria já criada
      createdCategory.current ??= await createCategory({ nome: 'Combos' })
      data.categoriaId = createdCategory.current.id
    }

    if (isEditing) {
      await updateProduct(id, data)
    } else {
      await createProduct(data)
    }

    // Volta para a lista com uma mensagem de sucesso
    navigate(listPath, {
      state: {
        feedback: {
          type: 'success',
          text: `${noun} "${data.nome}" ${isEditing ? 'atualizado' : 'cadastrado'} com sucesso.`,
        },
      },
    })
  }

  const title = `${isEditing ? 'Editar' : 'Novo'} ${noun.toLowerCase()}`
  const isLoading =
    product.status === 'loading' || formData.status === 'loading'
  const hasError = product.status === 'error' || formData.status === 'error'

  let content

  if (isLoading) {
    content = <StatusMessage type="loading" title="Carregando formulário..." />
  } else if (hasError) {
    content = (
      <StatusMessage
        type="error"
        title="Não foi possível carregar o formulário"
        message={(product.error ?? formData.error).message}
        onRetry={() => {
          product.reload()
          formData.reload()
        }}
      />
    )
  } else if (isEditing && (!product.data || Boolean(product.data.combo) !== combo)) {
    content = (
      <StatusMessage
        type="empty"
        title={`${noun} não encontrado`}
        message={`Esse ${noun.toLowerCase()} não existe ou já foi excluído.`}
      >
        <Link to={listPath} className="btn">
          Voltar para a lista
        </Link>
      </StatusMessage>
    )
  } else {
    const [categories, comboOptions] = formData.data
    const needsCategory = combo && !categories.some(isCombosName)
    content = (
      <ProductForm
        key={id ?? 'novo'}
        product={product.data}
        categories={needsCategory ? [NEW_CATEGORY, ...categories] : categories}
        comboOptions={comboOptions}
        listPath={listPath}
        onSubmit={handleSubmit}
        submitLabel={isEditing ? 'Salvar alterações' : `Cadastrar ${noun.toLowerCase()}`}
      />
    )
  }

  return (
    <section className="form-page">
      <h1>{title}</h1>
      {content}
    </section>
  )
}

export default AdminProductFormPage