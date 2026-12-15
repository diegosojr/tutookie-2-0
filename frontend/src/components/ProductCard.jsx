import { useState } from 'react'
import { Link } from 'react-router'
import { useCart } from '../hooks/useCart.js'
import { formatPrice } from '../utils/format.js'
import { hasPriceRange } from '../utils/complements.js'
import { formatLead } from '../utils/schedule.js'

function ProductCard({ product }) {
  const { addItem } = useCart()
  const [added, setAdded] = useState(false)

  const promo = Number(product.precoPromocional)
  const hasPromo = promo > 0 && promo < product.preco

  function handleAdd() {
    addItem(product)
    setAdded(true)
    setTimeout(() => setAdded(false), 1500)
  }

  return (
    <article
      className={`product-card${product.disponivel ? '' : ' product-card--unavailable'}`}
    >
      {product.etiqueta && <span className="badge">{product.etiqueta}</span>}

      <div className="product-card__media">
        {product.imagem ? (
          <img src={product.imagem} alt={product.nome} loading="lazy" />
        ) : (
          <div
            className="product-card__placeholder"
            role="img"
            aria-label={`Sem imagem cadastrada para ${product.nome}`}
          >
            Sem imagem
          </div>
        )}
      </div>

      <div className="product-card__body">
        <h3 className="product-card__title">
          <Link className="product-card__link" to={`/produto/${product.id}`}>
            {product.nome}
          </Link>
        </h3>
        <p className="product-card__desc">{product.descricao}</p>
        {product.porEncomenda && (
          <p className="made-to-order">
            Sob encomenda · agende com {formatLead(product.antecedenciaHoras)}{' '}
            de antecedência
          </p>
        )}

        <p className="product-card__price">
          {hasPromo ? (
            <>
              <s>
                <span className="visually-hidden">Preço original: </span>
                {formatPrice(product.preco)}
              </s>
              <span>
                <span className="visually-hidden">Preço promocional: </span>
                {formatPrice(promo)}
              </span>
            </>
          ) : (
            <span>
              {hasPriceRange(product) && <small>A partir de </small>}
              {formatPrice(product.preco)}
            </span>
          )}
        </p>

        {product.disponivel && product.combo ? (
          <Link
            to={`/produto/${product.id}`}
            className="btn btn--small product-card__add"
            aria-label={`Montar ${product.nome}`}
          >
            Montar combo
          </Link>
        ) : product.disponivel && product.complementos.length > 0 ? (
          <Link
            to={`/produto/${product.id}`}
            className="btn btn--small product-card__add"
            aria-label={`Escolher as opções de ${product.nome}`}
          >
            Escolher opções
          </Link>
        ) : product.disponivel ? (
          <>
            <button
              type="button"
              className="btn btn--small product-card__add"
              onClick={handleAdd}
              aria-label={`Adicionar ${product.nome} ao carrinho`}
            >
              {added
                ? 'Adicionado ✓'
                : product.porEncomenda
                  ? 'Encomendar'
                  : 'Adicionar'}
            </button>
            <span className="visually-hidden" role="status">
              {added ? `${product.nome} adicionado ao carrinho` : ''}
            </span>
          </>
        ) : (
          <p className="product-card__unavailable">Indisponível no momento</p>
        )}
      </div>
    </article>
  )
}

export default ProductCard