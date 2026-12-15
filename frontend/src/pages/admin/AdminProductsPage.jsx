import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import {
  listProducts,
  listCategories,
  deleteProduct,
} from '../../services/productService.js'
import { formatPrice } from '../../utils/format.js'
import { getSizes, hasPriceRange } from '../../utils/complements.js'
import { hasActivePromotion } from '../../utils/product.js'
import StatusMessage from '../../components/StatusMessage.jsx'
import Pagination from '../../components/Pagination.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'

const PAGE_SIZE = 6
const NO_FILTERS = { q: '', categoria: '', disponibilidade: '' }

// Com "combo", mostra só os combos (/admin/combos); sem, só os produtos comuns.
function AdminProductsPage({ combo = false }) {
  const basePath = combo ? '/admin/combos' : '/admin/produtos'
  const noun = combo ? 'combo' : 'produto'
  const title = combo ? 'Combos' : 'Produtos'
  const location = useLocation()
  const categories = useAsyncData(listCategories)

  const [searchInput, setSearchInput] = useState('')
  const [filters, setFilters] = useState(NO_FILTERS)
  const [page, setPage] = useState(1)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  // Mensagem de sucesso que vem do formulário (ex.: "Produto cadastrado")
  const [feedback, setFeedback] = useState(
    () => location.state?.feedback ?? null,
  )

  // A busca por texto só é enviada à API depois de uma pausa na digitação
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((current) =>
        current.q === searchInput ? current : { ...current, q: searchInput },
      )
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [searchInput])

  // Filtros e paginação são feitos pela API
  const fetchProducts = useCallback(
    () =>
      listProducts({
        q: filters.q.trim(),
        categoria: filters.categoria,
        disponivel: filters.disponibilidade,
        tipo: combo ? 'combo' : 'simples',
        pagina: page,
        limite: PAGE_SIZE,
      }),
    [filters, page, combo],
  )
  const products = useAsyncData(fetchProducts)

  function changeFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value }))
    setPage(1)
  }

  function clearFilters() {
    setSearchInput('')
    setFilters(NO_FILTERS)
    setPage(1)
  }

  async function confirmDelete() {
    setDeleting(true)
    try {
      await deleteProduct(toDelete.id)
      setFeedback({
        type: 'success',
        text: `${combo ? 'Combo' : 'Produto'} "${toDelete.nome}" excluído.`,
      })
      products.reload()
    } catch (error) {
      setFeedback({ type: 'error', text: error.message })
    } finally {
      setDeleting(false)
      setToDelete(null)
    }
  }

  const isLoading =
    products.status === 'loading' || categories.status === 'loading'
  const hasError = products.status === 'error' || categories.status === 'error'

  let content

  if (isLoading) {
    content = <StatusMessage type="loading" title={`Carregando ${noun}s...`} />
  } else if (hasError) {
    content = (
      <StatusMessage
        type="error"
        title={`Não foi possível carregar os ${noun}s`}
        message={(products.error ?? categories.error).message}
        onRetry={() => {
          products.reload()
          categories.reload()
        }}
      />
    )
  } else {
    const { data: items, page: currentPage, total, totalPages } = products.data
    const hasFilters = Boolean(
      filters.q || filters.categoria || filters.disponibilidade,
    )
    const noProductsAtAll = total === 0 && !hasFilters

    content = (
      <>
        {!noProductsAtAll && (
          <form
            className="filters"
            role="search"
            aria-label="Filtrar produtos do painel"
            onSubmit={(event) => event.preventDefault()}
          >
            <div className="field">
              <label htmlFor="admin-busca">Buscar pelo nome</label>
              <input
                id="admin-busca"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="admin-categoria">Categoria</label>
              <select
                id="admin-categoria"
                value={filters.categoria}
                onChange={(event) =>
                  changeFilter('categoria', event.target.value)
                }
              >
                <option value="">Todas</option>
                {categories.data.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="admin-disponibilidade">Disponibilidade</label>
              <select
                id="admin-disponibilidade"
                value={filters.disponibilidade}
                onChange={(event) =>
                  changeFilter('disponibilidade', event.target.value)
                }
              >
                <option value="">Todas</option>
                <option value="sim">Disponíveis</option>
                <option value="nao">Indisponíveis</option>
              </select>
            </div>

            {hasFilters && (
              <button
                type="button"
                className="btn btn--secondary"
                onClick={clearFilters}
              >
                Limpar filtros
              </button>
            )}
          </form>
        )}

        {noProductsAtAll ? (
          <StatusMessage
            type="empty"
            title={`Nenhum ${noun} cadastrado`}
            message={
              combo
                ? 'Monte um combo com os produtos que já estão cadastrados.'
                : 'Cadastre o primeiro produto da loja.'
            }
          >
            <Link to={`${basePath}/novo`} className="btn">
              Cadastrar {noun}
            </Link>
          </StatusMessage>
        ) : total === 0 ? (
          <StatusMessage
            type="empty"
            title={`Nenhum ${noun} encontrado`}
            message="Tente outro nome ou remova algum filtro."
            onRetry={clearFilters}
            actionLabel="Limpar filtros"
          />
        ) : (
          <>
            <p className="catalog__count" role="status">
              {total === 1 ? `1 ${noun}` : `${total} ${noun}s`}
              {totalPages > 1 && ` — página ${currentPage} de ${totalPages}`}
            </p>

            <div
              className="table-wrap"
              role="region"
              aria-label="Tabela de produtos (use as setas para rolar para o lado, se necessário)"
              tabIndex={0}
            >
              <table className="admin-table">
                <caption className="visually-hidden">
                  Lista de produtos cadastrados
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Imagem</th>
                    <th scope="col">Nome</th>
                    <th scope="col">Categoria</th>
                    <th scope="col">Preço</th>
                    <th scope="col">Promoção</th>
                    <th scope="col">Disponibilidade</th>
                    <th scope="col">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((product) => (
                    <tr key={product.id}>
                      <td>
                        {product.imagem ? (
                          <img
                            className="admin-table__thumb"
                            src={product.imagem}
                            alt=""
                          />
                        ) : (
                          <span
                            className="admin-table__thumb admin-table__thumb--empty"
                            aria-hidden="true"
                          >
                            —
                          </span>
                        )}
                      </td>
                      <th scope="row" className="admin-table__name">
                        {product.nome}
                        {product.combo && (
                          <span className="admin-table__note">
                            {product.combo.quantidade} itens ·{' '}
                            {product.combo.produtos.length} sabores
                          </span>
                        )}
                        {product.complementos.length > 0 && (
                          <span className="admin-table__note">
                            {getSizes(product)
                              .map((option) => option.nome)
                              .join(', ') || 'Com complementos'}
                          </span>
                        )}
                      </th>
                      <td>{product.categoriaNome ?? 'Sem categoria'}</td>
                      <td>
                        {hasPriceRange(product) && 'A partir de '}
                        {formatPrice(product.preco)}
                      </td>
                      <td>
                        {hasActivePromotion(product)
                          ? formatPrice(product.precoPromocional)
                          : '—'}
                      </td>
                      <td>
                        <span
                          className={`status-tag ${product.disponivel ? 'status-tag--yes' : 'status-tag--no'}`}
                        >
                          {product.disponivel ? 'Disponível' : 'Indisponível'}
                        </span>
                      </td>
                      <td>
                        <div className="admin-table__actions">
                          <Link
                            to={`${basePath}/${product.id}/editar`}
                            className="btn btn--secondary btn--small"
                            aria-label={`Editar ${product.nome}`}
                          >
                            Editar
                          </Link>
                          <button
                            type="button"
                            className="btn btn--danger btn--small"
                            aria-label={`Excluir ${product.nome}`}
                            onClick={() => {
                              setFeedback(null)
                              setToDelete(product)
                            }}
                          >
                            Excluir
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={currentPage}
              totalPages={totalPages}
              onChange={setPage}
            />
          </>
        )}
      </>
    )
  }

  return (
    <>
      <div className="page-actions">
        <h1>{title}</h1>
        <div className="page-actions__buttons">
          <Link to={`${basePath}/organizar`} className="btn btn--secondary">
            Mudar a ordem
          </Link>
          <Link to={`${basePath}/novo`} className="btn">
            Novo {noun}
          </Link>
        </div>
      </div>

      {feedback && (
        <p
          className={`form-alert${feedback.type === 'success' ? ' form-alert--success' : ''}`}
          role={feedback.type === 'success' ? 'status' : 'alert'}
        >
          {feedback.text}
        </p>
      )}

      {content}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={`Excluir ${noun}?`}
        message={
          toDelete
            ? `Tem certeza de que deseja excluir "${toDelete.nome}"? Esta ação não pode ser desfeita.`
            : ''
        }
        confirmLabel="Sim, excluir"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  )
}

export default AdminProductsPage