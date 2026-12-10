import { Link } from 'react-router'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { listProducts } from '../../services/productService.js'
import ProductCard from '../../components/ProductCard.jsx'
import StatusMessage from '../../components/StatusMessage.jsx'

// Destaques: até 4 produtos disponíveis com etiqueta (a API faz o filtro)
const loadFeatured = () => listProducts({ destaque: '1', limite: 4 })

function HomePage() {
  const products = useAsyncData(loadFeatured)
  const featured = products.data?.data ?? []

  return (
    <>
      {/* O banner fica no layout. Aqui, a apresentação da loja. */}
      <section className="intro" aria-labelledby="intro-title">
        {/* Título principal da página, visível apenas para leitores de tela */}
        <h1 id="intro-title" className="visually-hidden">
          Tutookie Cookies
        </h1>
        <p className="intro__eyebrow">Campina Grande — Paraíba</p>
        <p className="intro__tagline">Cookies artesanais</p>
        <div className="intro__actions">
          <Link to="/produtos" className="btn btn--small">
            Ver produtos
          </Link>
          <Link to="/promocoes" className="btn btn--secondary btn--small">
            Ver promoções
          </Link>
        </div>
      </section>

      <section className="section" aria-labelledby="destaques-title">
        <div className="section__header">
          <h2 id="destaques-title">Destaques</h2>
          <Link to="/produtos">Ver todos</Link>
        </div>

        {products.status === 'loading' && (
          <StatusMessage type="loading" title="Carregando produtos..." />
        )}

        {products.status === 'error' && (
          <StatusMessage
            type="error"
            title="Não foi possível carregar os produtos"
            message={products.error.message}
            onRetry={products.reload}
          />
        )}

        {products.status === 'success' && featured.length === 0 && (
          <StatusMessage
            type="empty"
            title="Nenhum destaque no momento"
            message="Volte em breve para conhecer as novidades."
          />
        )}

        {products.status === 'success' && featured.length > 0 && (
          <ul className="grid grid--products">
            {featured.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

export default HomePage