import { useState } from 'react'

// O cliente escolhe os sabores do combo, seguindo as regras do painel:
// quantidade total e máximo de itens do mesmo sabor (0 = sem limite).
function ComboBuilder({ product, onAdd, actionLabel = 'Adicionar ao carrinho' }) {
  const { quantidade: size, maxPorSabor, opcoes } = product.combo
  const [amounts, setAmounts] = useState({})

  const limit = maxPorSabor > 0 ? Math.min(maxPorSabor, size) : size
  const chosen = Object.values(amounts).reduce((sum, value) => sum + value, 0)
  const missing = size - chosen

  // Os sabores disponíveis agora não bastam para completar o combo
  if (opcoes.length * limit < size) {
    return (
      <p className="form-alert" role="status">
        Este combo está sem sabores suficientes no momento.
      </p>
    )
  }

  function change(id, step) {
    setAmounts((current) => ({ ...current, [id]: (current[id] ?? 0) + step }))
  }

  function handleAdd() {
    const options = opcoes.filter((option) => amounts[option.id] > 0)
    const choices = options.map((option) => ({
      produtoId: option.id,
      nome: option.nome,
      quantidade: amounts[option.id],
    }))
    // Sabor sob encomenda faz o combo todo ser sob encomenda
    const ordered = [product, ...options].filter((item) => item.porEncomenda)
    onAdd(
      {
        ...product,
        porEncomenda: ordered.length > 0,
        antecedenciaHoras: Math.max(
          0,
          ...ordered.map((item) => item.antecedenciaHoras),
        ),
      },
      choices,
    )
    setAmounts({})
  }

  return (
    <section className="combo" aria-labelledby="combo-title">
      <h2 id="combo-title">Escolha {size} itens</h2>
      <p className="field__hint">
        {limit < size
          ? `Até ${limit} do mesmo sabor.`
          : 'Pode repetir o sabor à vontade.'}
      </p>

      <ul className="combo__options">
        {opcoes.map((option) => {
          const amount = amounts[option.id] ?? 0
          return (
            <li key={option.id} className="combo__option">
              {option.imagem ? (
                <img src={option.imagem} alt="" loading="lazy" />
              ) : (
                <span className="combo__no-image" aria-hidden="true" />
              )}
              <span className="combo__name">{option.nome}</span>
              <div className="qty">
                <button
                  type="button"
                  className="qty__btn"
                  aria-label={`Tirar ${option.nome}`}
                  onClick={() => change(option.id, -1)}
                  disabled={amount === 0}
                >
                  −
                </button>
                <span className="qty__value" aria-live="polite">
                  <span className="visually-hidden">Quantidade: </span>
                  {amount}
                </span>
                <button
                  type="button"
                  className="qty__btn"
                  aria-label={`Adicionar ${option.nome}`}
                  onClick={() => change(option.id, 1)}
                  disabled={missing === 0 || amount >= limit}
                >
                  +
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      <div className="combo__footer">
        <p role="status">
          <strong>
            {chosen} de {size}
          </strong>{' '}
          {missing === 0
            ? '· combo completo!'
            : missing === 1
              ? '· falta 1'
              : `· faltam ${missing}`}
        </p>
        <button
          type="button"
          className="btn"
          onClick={handleAdd}
          disabled={missing !== 0}
        >
          {actionLabel}
        </button>
      </div>
    </section>
  )
}

export default ComboBuilder
