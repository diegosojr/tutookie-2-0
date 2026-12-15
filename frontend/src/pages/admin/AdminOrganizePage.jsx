import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import {
  listCategories,
  reorderCategories,
  reorderProducts,
} from '../../services/productService.js'
import { listAllProducts } from '../../services/adminService.js'
import SortableList from '../../components/SortableList.jsx'
import StatusMessage from '../../components/StatusMessage.jsx'

const loadProducts = async () => {
  const [items, categories] = await Promise.all([
    listAllProducts(),
    listCategories(),
  ])
  return { items, categories }
}
const loadCombos = async () => ({
  items: await listAllProducts('combo'),
  categories: [],
})
const loadCategories = async () => ({
  items: await listCategories(),
  categories: [],
})

const KINDS = {
  produtos: {
    title: 'Ordem dos produtos',
    back: '/admin/produtos',
    help: 'Esta é a ordem da página Produtos da loja. Os combos aparecem junto, porque lá eles também ficam misturados.',
    load: loadProducts,
    save: reorderProducts,
  },
  combos: {
    title: 'Ordem dos combos',
    back: '/admin/combos',
    help: 'Aqui os combos trocam de lugar só entre eles. Para colocar um combo antes ou depois de um produto, use a ordem dos produtos.',
    load: loadCombos,
    save: reorderProducts,
  },
  categorias: {
    title: 'Ordem das categorias',
    back: '/admin/categorias',
    help: 'Esta é a ordem da barra de categorias da loja.',
    load: loadCategories,
    save: reorderCategories,
  },
}

function describe(item) {
  return [
    item.combo && 'Combo',
    item.categoriaNome,
    item.disponivel === false && 'Indisponível',
  ]
    .filter(Boolean)
    .join(' · ')
}

function AdminOrganizePage({ kind = 'produtos' }) {
  const config = KINDS[kind]
  const result = useAsyncData(config.load)
  const [categoryId, setCategoryId] = useState('')
  const [draft, setDraft] = useState(null) // ordem nova, ainda não salva
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const dirty = draft !== null

  // Avisa antes de fechar a janela com uma mudança não salva
  useEffect(() => {
    if (!dirty) return undefined
    const warn = (event) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  async function save() {
    setSaving(true)
    setFeedback(null)
    try {
      await config.save(draft.map((item) => item.id))
      setFeedback({ type: 'success', text: 'Ordem salva. A loja já está assim.' })
      setDraft(null)
      result.reload()
    } catch (error) {
      setFeedback({ type: 'error', text: error.message })
    } finally {
      setSaving(false)
    }
  }

  let content

  if (result.status === 'loading') {
    content = <StatusMessage type="loading" title="Carregando a lista..." />
  } else if (result.status === 'error') {
    content = (
      <StatusMessage
        type="error"
        title="Não foi possível carregar a lista"
        message={result.error.message}
        onRetry={result.reload}
      />
    )
  } else {
    const { items, categories } = result.data
    const saved = categoryId
      ? items.filter((item) => item.categoriaId === categoryId)
      : items
    const shown = (draft ?? saved).map((item) => ({
      ...item,
      detalhe: describe(item),
    }))

    content = (
      <>
        {categories.length > 1 && (
          <div className="field organize__filter">
            <label htmlFor="organizar-categoria">Mostrar</label>
            <select
              id="organizar-categoria"
              value={categoryId}
              disabled={dirty}
              onChange={(event) => {
                setCategoryId(event.target.value)
                setFeedback(null)
              }}
            >
              <option value="">Todos os produtos</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  Só {category.nome}
                </option>
              ))}
            </select>
          </div>
        )}

        {shown.length < 2 ? (
          <StatusMessage
            type="empty"
            title="Nada para organizar aqui"
            message="É preciso ter pelo menos dois itens na lista."
          />
        ) : (
          <>
            <SortableList
              label={config.title}
              items={shown}
              disabled={saving}
              onChange={(next) => {
                setDraft(next)
                setFeedback(null)
              }}
            />
            {dirty && (
              <div className="organize__bar">
                <span>A ordem nova ainda não foi salva.</span>
                <button
                  type="button"
                  className="btn btn--secondary btn--small"
                  disabled={saving}
                  onClick={() => setDraft(null)}
                >
                  Desfazer
                </button>
                <button
                  type="button"
                  className="btn btn--small"
                  disabled={saving}
                  onClick={save}
                >
                  {saving ? 'Salvando...' : 'Salvar ordem'}
                </button>
              </div>
            )}
          </>
        )}
      </>
    )
  }

  return (
    <div className="organize">
      <div className="page-actions">
        <h1>{config.title}</h1>
        <Link to={config.back} className="btn btn--secondary">
          Voltar
        </Link>
      </div>
      <p>
        Arraste um item para cima ou para baixo, ou use as setas. {config.help}
      </p>

      {feedback && (
        <p
          className={`form-alert${feedback.type === 'success' ? ' form-alert--success' : ''}`}
          role={feedback.type === 'success' ? 'status' : 'alert'}
        >
          {feedback.text}
        </p>
      )}

      {content}
    </div>
  )
}

export default AdminOrganizePage
