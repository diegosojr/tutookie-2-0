import { useState } from 'react'
import { getProductById } from '../services/productService.js'
import { formatPrice } from '../utils/format.js'
import { describeDetails, getFinalPrice } from '../utils/product.js'
import ComboBuilder from './ComboBuilder.jsx'
import ComplementPicker from './ComplementPicker.jsx'

const MAX_QUANTITY = 999

function ItemRow({ item, onQuantity, onRemove }) {
  return (
    <li className="cart-item">
      <p className="cart-item__name">{item.nome}</p>
      {describeDetails(item) && <p className="item-choices">{describeDetails(item)}</p>}
      <div className="cart-item__row">
        <div className="qty">
          <button
            type="button"
            className="qty__btn"
            aria-label={`Diminuir a quantidade de ${item.nome}`}
            onClick={() => onQuantity(item.quantidade - 1)}
            disabled={item.quantidade <= 1}
          >
            −
          </button>
          <input
            className="qty__input"
            type="text"
            inputMode="numeric"
            aria-label={`Quantidade de ${item.nome}`}
            value={item.quantidade || ''}
            onChange={(event) =>
              onQuantity(Number(event.target.value.replace(/\D/g, '').slice(0, 3)))
            }
          />
          <button
            type="button"
            className="qty__btn"
            aria-label={`Aumentar a quantidade de ${item.nome}`}
            onClick={() => onQuantity(item.quantidade + 1)}
            disabled={item.quantidade >= MAX_QUANTITY}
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
        aria-label={`Remover ${item.nome}`}
        onClick={onRemove}
      >
        Remover
      </button>
    </li>
  )
}

// Produtos de um pedido lançado ou editado pela loja: muda a quantidade,
// remove e adiciona, com os mesmos tamanhos e sabores que o cliente escolhe.
function OrderItemsField({ items, products, categories, error, onChange }) {
  const [product, setProduct] = useState(null)
  const [selectedId, setSelectedId] = useState('')
  const [loadError, setLoadError] = useState('')
  const [added, setAdded] = useState('')

  async function handleSelect(event) {
    const id = event.target.value
    setSelectedId(id)
    setProduct(null)
    setLoadError('')
    setAdded('')
    if (!id) return
    try {
      const found = await getProductById(id)
      if (found) setProduct(found)
      else setLoadError('Este produto não existe mais.')
    } catch (failure) {
      setLoadError(failure.message)
    }
  }

  function handleAdd(chosen = product, choices = [], complements = []) {
    const details = JSON.stringify([choices, complements])
    const same = items.find(
      (item) =>
        item.linha === undefined &&
        item.produtoId === chosen.id &&
        JSON.stringify([item.escolhas, item.complementos]) === details,
    )
    onChange(
      same
        ? items.map((item) =>
            item === same
              ? { ...item, quantidade: Math.min(item.quantidade + 1, MAX_QUANTITY) }
              : item,
          )
        : [
            ...items,
            {
              key: `${chosen.id}-${details}`,
              produtoId: chosen.id,
              nome: chosen.nome,
              preco: getFinalPrice(chosen, complements),
              quantidade: 1,
              escolhas: choices,
              complementos: complements,
            },
          ],
    )
    setAdded(chosen.nome)
    setProduct(null)
    setSelectedId('')
  }

  // Ignora a resposta de um produto que já não é o escolhido
  const current = product?.id === selectedId ? product : null

  return (
    <div id="pedido-itens" className="order-items" tabIndex={-1}>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
      {items.length === 0 ? (
        <p className="field__hint">Nenhum produto ainda. Escolha abaixo.</p>
      ) : (
        <ul className="order-items__list">
          {items.map((item) => (
            <ItemRow
              key={item.key}
              item={item}
              onQuantity={(quantidade) =>
                onChange(
                  items.map((other) =>
                    other.key === item.key ? { ...other, quantidade } : other,
                  ),
                )
              }
              onRemove={() => onChange(items.filter((other) => other.key !== item.key))}
            />
          ))}
        </ul>
      )}

      <div className="order-items__add">
        <div className="field">
          <label htmlFor="pedido-produto">Adicionar produto</label>
          <select id="pedido-produto" value={selectedId} onChange={handleSelect}>
            <option value="">Escolha um produto</option>
            {categories.map((category) => {
              const options = products.filter((item) => item.categoriaId === category.id)
              return (
                options.length > 0 && (
                  <optgroup key={category.id} label={category.nome}>
                    {options.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.nome}
                        {!item.disponivel && ' (indisponível na loja)'}
                      </option>
                    ))}
                  </optgroup>
                )
              )
            })}
          </select>
        </div>

        {selectedId && !current && !loadError && (
          <p className="field__hint" role="status">
            Carregando produto...
          </p>
        )}
        {loadError && (
          <p className="field__error" role="alert">
            {loadError}
          </p>
        )}
        {added && (
          <p className="form-alert form-alert--success" role="status">
            {added} entrou na lista. Só vale depois de salvar.
          </p>
        )}

        {current?.combo && (
          <ComboBuilder
            key={current.id}
            product={current}
            onAdd={handleAdd}
            actionLabel="Adicionar ao pedido"
          />
        )}
        {current && !current.combo && current.complementos.length > 0 && (
          <ComplementPicker
            key={current.id}
            product={current}
            onAdd={handleAdd}
            actionLabel="Adicionar ao pedido"
          />
        )}
        {current && !current.combo && current.complementos.length === 0 && (
          <button type="button" className="btn" onClick={() => handleAdd()}>
            Adicionar ao pedido · {formatPrice(getFinalPrice(current))}
          </button>
        )}
      </div>
    </div>
  )
}

export default OrderItemsField
