import { useEffect } from 'react'
import { Link } from 'react-router'
import { useCart } from '../../hooks/useCart.js'
import { formatPrice } from '../../utils/format.js'
import { describeDetails } from '../../utils/product.js'
import StatusMessage from '../../components/StatusMessage.jsx'
import { formatLead } from '../../utils/schedule.js'

function CartPage() {
  const {
    items,
    count,
    subtotal,
    maxQuantity,
    setQuantity,
    removeItem,
    clear,
    requiresSchedule,
    scheduleLeadHours,
    refreshCart,
    hasProblems,
  } = useCart()

  // Preços e produtos podem ter mudado desde que o cliente escolheu
  useEffect(() => {
    refreshCart()
  }, [refreshCart])

  if (items.length === 0) {
    return (
      <>
        <header className="page-header">
          <h1>Carrinho</h1>
        </header>
        <StatusMessage
          type="empty"
          title="Seu carrinho está vazio"
          message="Escolha seus cookies favoritos e adicione aqui."
        >
          <Link to="/produtos" className="btn">
            Ver produtos
          </Link>
        </StatusMessage>
      </>
    )
  }

  return (
    <>
      <header className="page-header">
        <h1>Carrinho</h1>
        <p>{count === 1 ? '1 item' : `${count} itens`} no carrinho.</p>
      </header>

      <div className="cart-layout">
        <ul className="cart-list">
          {items.map((item) => (
            <li key={item.key} className="cart-item">
              <p className="cart-item__name">
                <Link to={`/produto/${item.productId}`}>{item.nome}</Link>
              </p>
              {describeDetails(item) && (
                <p className="item-choices">{describeDetails(item)}</p>
              )}
              {item.problema && (
                <p className="field__error" role="alert">
                  {item.problema}
                </p>
              )}

              <div className="cart-item__row">
                <div className="qty">
                  <button
                    type="button"
                    className="qty__btn"
                    aria-label={`Diminuir a quantidade de ${item.nome}`}
                    onClick={() => setQuantity(item.key, item.quantidade - 1)}
                    disabled={item.quantidade <= 1}
                  >
                    −
                  </button>
                  <span className="qty__value" aria-live="polite">
                    <span className="visually-hidden">Quantidade: </span>
                    {item.quantidade}
                  </span>
                  <button
                    type="button"
                    className="qty__btn"
                    aria-label={`Aumentar a quantidade de ${item.nome}`}
                    onClick={() => setQuantity(item.key, item.quantidade + 1)}
                    disabled={item.quantidade >= maxQuantity}
                  >
                    +
                  </button>
                </div>

                <p className="cart-item__price">
                  {formatPrice(item.preco)} cada ·{' '}
                  <strong>{formatPrice(item.preco * item.quantidade)}</strong>
                </p>
              </div>

              <button
                type="button"
                className="link-button"
                onClick={() => removeItem(item.key)}
                aria-label={`Remover ${item.nome} do carrinho`}
              >
                Remover
              </button>
            </li>
          ))}
        </ul>

        <aside className="summary" aria-labelledby="resumo-title">
          <h2 id="resumo-title">Resumo</h2>
          <p className="summary__row summary__row--total">
            <span>Subtotal</span>
            <span>{formatPrice(subtotal)}</span>
          </p>
          <p className="summary__note">
            A taxa de entrega é calculada na finalização, de acordo com o seu
            bairro.
          </p>

          {requiresSchedule && (
            <p className="summary__note">
              Há produtos sob encomenda no carrinho: na finalização você escolhe
              a data e o horário, com pelo menos{' '}
              {formatLead(scheduleLeadHours)} de antecedência.
            </p>
          )}
          
          <div className="summary__actions">
            {hasProblems ? (
              <p className="field__error">
                Remova os produtos com aviso para finalizar a compra.
              </p>
            ) : (
              <Link to="/finalizar-compra" className="btn">
                Finalizar compra
              </Link>
            )}
            <Link to="/produtos" className="btn btn--secondary">
              Continuar comprando
            </Link>
            <button type="button" className="link-button" onClick={clear}>
              Esvaziar carrinho
            </button>
          </div>
        </aside>
      </div>
    </>
  )
}

export default CartPage