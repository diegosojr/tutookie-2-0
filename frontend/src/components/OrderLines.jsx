import { formatPrice } from '../utils/format.js'
import { describeChoices } from '../utils/product.js'

// Itens de um pedido já feito, com os sabores dos combos.
function OrderLines({ items }) {
  return (
    <ul className="summary__lines">
      {items.map((item, index) => (
        <li key={`${item.produtoId}-${index}`} className="summary__row">
          <span>
            {item.quantidade}x {item.nome}
            {item.escolhas?.length > 0 && (
              <span className="item-choices">{describeChoices(item.escolhas)}</span>
            )}
          </span>
          <span>{formatPrice(item.subtotal)}</span>
        </li>
      ))}
    </ul>
  )
}

export default OrderLines
