import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { listProducts, listCategories } from '../../services/productService.js'
import ProductCard from '../../components/ProductCard.jsx'
import StatusMessage from '../../components/StatusMessage.jsx'
import Pagination from '../../components/Pagination.jsx'

const PAGE_SIZE = 8
const OBJECT_ID = /^[a-f\d]{24}$/i

// Atualiza os parâmetros da URL (ao mudar um filtro, volta para a página 1).
function applyChanges(previous, changes, resetPage) {
  const next = new URLSearchParams(previous)
  for (const [key, value] of Object.entries(changes)) {
    if (value === '' || value === null) next.delete(key)
    else next.set(key, String(value))
  }
  if (resetPage) next.delete('pagina')
  return next
}

function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const categories = useAsyncData(listCategories)
  const resultsTitleRef = useRef(null)

  // Texto que o usuário está digitando (vai para a URL depois de uma pausa)
  const [draft, setDraft] = useState(null)

  // Os filtros ficam na URL: /produtos?q=...&categoria=...&promo=1&pagina=2
  const query = searchParams.get('q') ?? ''
  const categoryParam = searchParams.get('categoria') ?? ''
  const categoryId = OBJECT_ID.test(categoryParam) ? categoryParam : ''
  const onlyPromo = searchParams.get('promo') === '1'
  const requestedPage = Number(searchParams.get('pagina')) || 1

  // A busca, os filtros e a paginação são feitos pela API
  const fetchProducts = useCallback(
    () =>
      listProducts({
        q: query.trim(),
        categoria: categoryId,
        promo: onlyPromo ? '1' : '',
        pagina: requestedPage,
        limite: PAGE_SIZE,
      }),
    [query, categoryId, onlyPromo, requestedPage],
  )
  const products = useAsyncData(fetchProducts)

  // Espera 0,4 s depois da última tecla antes de buscar
  useEffect(() => {
    if (draft === null) return undefined

    const timer = setTimeout(() => {
      setSearchParams((previous) => applyChanges(previous, { q: draft }, true), {
        replace: true,
      })
      setDraft(null)
    }, 400)

    return () => clearTimeout(timer)
  }, [draft, setSearchParams])

  function changeFilter(changes) {
    setSearchParams((previous) => applyChanges(previous, changes, true), {
      replace: true,
    })
  }

  function clearFilters() {
    setDraft(null)
    setSearchParams({}, { replace: true })
  }

  function goToPage(number) {
    setSearchParams(
      (previous) => applyChanges(previous, { pagina: number }, false),
      { replace: false },
    )
    // Leva o foco do teclado para o início dos resultados
    resultsTitleRef.current?.focus()
  }

  function reloadAll() {
    products.reload()
    categories.reload()
  }

  const isLoading =
    products.status === 'loading' || categories.status === 'loading'
  const hasError = products.status === 'error' || categories.status === 'error'

  let content

  if (isLoading) {
    content = <StatusMessage type="loading" title="Carregando produtos..." />
  } else if (hasError) {
    content = (
      <StatusMessage
        type="error"
        title="Não foi possível carregar o catálogo"
        message={(products.error ?? categories.error).message}
        onRetry={reloadAll}
      />
    )
  } else {
    const { data: items, page, total, totalPages } = products.data
    const hasFilters = Boolean(query || categoryId || onlyPromo)

    content = (
      <>
        <form
          className="filters"
          role="search"
          aria-label="Filtrar produtos"
          onSubmit={(event) => event.preventDefault()}
        >
          <div className="field">
            <label htmlFor="busca">Buscar produto</label>
            <input
              id="busca"
              type="search"
              value={draft ?? query}
              placeholder="Ex.: chocolate"
              onChange={(event) => setDraft(event.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="categoria">Categoria</label>
            <select
              id="categoria"
              value={categoryId}
              onChange={(event) => changeFilter({ categoria: event.target.value })}
            >
              <option value="">Todas as categorias</option>
              {categories.data.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.nome}
                </option>
              ))}
            </select>
          </div>

          <div className="field field--check">
            <input
              id="promo"
              type="checkbox"
              checked={onlyPromo}
              onChange={(event) =>
                changeFilter({ promo: event.target.checked ? '1' : '' })
              }
            />
            <label htmlFor="promo">Somente promoções</label>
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

        <h2
          className="catalog__results-title"
          ref={resultsTitleRef}
          tabIndex={-1}
        >
          Resultados
        </h2>

        {total === 0 && !hasFilters ? (
          <StatusMessage
            type="empty"
            title="Ainda não há produtos cadastrados"
            message="Volte em breve para conhecer os sabores da Tutookie."
          />
        ) : total === 0 ? (
          <StatusMessage
            type="empty"
            title="Nenhum produto encontrado"
            message="Tente buscar por outro nome ou remover algum filtro."
            onRetry={clearFilters}
            actionLabel="Limpar filtros"
          />
        ) : (
          <>
            <p className="catalog__count" role="status">
              {total === 1 ? '1 produto encontrado' : `${total} produtos encontrados`}
              {totalPages > 1 && ` — página ${page} de ${totalPages}`}
            </p>

            <ul className="grid grid--products">
              {items.map((product) => (
                <li key={product.id}>
                  <ProductCard product={product} />
                </li>
              ))}
            </ul>

            <Pagination page={page} totalPages={totalPages} onChange={goToPage} />
          </>
        )}
      </>
    )
  }

  return (
    <>
      <header className="page-header">
        <h1>Produtos</h1>
        <p>Busque pelo nome, escolha uma categoria ou veja só as promoções.</p>
      </header>
      {content}
    </>
  )
}

export default CatalogPage