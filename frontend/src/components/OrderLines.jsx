import { formatPrice } from '../utils/format.js'
import { describeDetails } from '../utils/product.js'

// Itens de um pedido já feito, com os sabores dos combos e os complementos.
function OrderLines({ items }) {
  return (
    <ul className="summary__lines">
      {items.map((item, index) => (
        <li key={`${item.produtoId}-${index}`} className="summary__row">
          <span>
            {item.quantidade}x {item.nome}
            {describeDetails(item) && (
              <span className="item-choices">{describeDetails(item)}</span>
            )}
          </span>
          <span>{formatPrice(item.subtotal)}</span>
        </li>
      ))}
    </ul>
  )
}

export default OrderLines
