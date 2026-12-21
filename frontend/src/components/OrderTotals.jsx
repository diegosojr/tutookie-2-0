import { formatPrice } from '../utils/format.js'
import { isPickup } from '../utils/orders.js'

// Subtotal, desconto, entrega e total de um pedido já feito.
function OrderTotals({ order }) {
  const freeShipping =
    order.cupom?.tipo === 'frete_gratis' && order.taxaEntrega === 0
  const { bairro } = order.endereco

  return (
    <>
      <p className="summary__row">
        <span>Subtotal</span>
        <span>{formatPrice(order.subtotal)}</span>
      </p>
      {order.desconto > 0 && (
        <p className="summary__row summary__row--discount">
          <span>Desconto{order.cupom && ` (cupom ${order.cupom.codigo})`}</span>
          <span>− {formatPrice(order.desconto)}</span>
        </p>
      )}
      <p className="summary__row">
        <span>
          {isPickup(order)
            ? 'Retirada no local'
            : `Entrega${bairro ? ` (${bairro})` : ''}`}
        </span>
        <span>
          {isPickup(order)
            ? 'Sem taxa'
            : freeShipping
            ? `Grátis (cupom ${order.cupom.codigo})`
            : formatPrice(order.taxaEntrega)}
        </span>
      </p>
      <p className="summary__row summary__row--total">
        <span>Total</span>
        <span>{formatPrice(order.total)}</span>
      </p>
    </>
  )
}

export default OrderTotals
