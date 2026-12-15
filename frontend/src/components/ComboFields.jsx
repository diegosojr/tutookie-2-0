// Campos do combo no formulário do painel: tamanho, limite por sabor e
// os produtos que o cliente pode escolher.
function ComboFields({ values, errors, products, categories, setField }) {
  const selected = new Set(values.comboProdutos)
  const groups = categories
    .map((category) => ({
      ...category,
      products: products.filter((item) => item.categoriaId === category.id),
    }))
    .filter((group) => group.products.length > 0)
  const total = products.filter((item) => selected.has(item.id)).length

  function toggle(ids, checked) {
    const next = new Set(selected)
    for (const id of ids) {
      if (checked) next.add(id)
      else next.delete(id)
    }
    setField('comboProdutos', [...next])
  }

  return (
    <>
      <div className="form-row">
        <div className="field">
          <label htmlFor="campo-comboQuantidade">
            Quantos itens o cliente escolhe <span aria-hidden="true">*</span>
          </label>
          <input
            id="campo-comboQuantidade"
            type="text"
            inputMode="numeric"
            value={values.comboQuantidade}
            onChange={(event) => setField('comboQuantidade', event.target.value)}
            aria-required="true"
            aria-invalid={errors.comboQuantidade ? 'true' : undefined}
            aria-describedby="dica-comboQuantidade"
          />
          <p className="field__hint" id="dica-comboQuantidade">
            Exemplo: 5, para um combo de 5 cookies.
          </p>
          {errors.comboQuantidade && (
            <p className="field__error">{errors.comboQuantidade}</p>
          )}
        </div>

        <div className="field">
          <label htmlFor="campo-comboMaxPorSabor">
            Máximo do mesmo sabor
          </label>
          <input
            id="campo-comboMaxPorSabor"
            type="text"
            inputMode="numeric"
            value={values.comboMaxPorSabor}
            onChange={(event) => setField('comboMaxPorSabor', event.target.value)}
            aria-invalid={errors.comboMaxPorSabor ? 'true' : undefined}
            aria-describedby="dica-comboMaxPorSabor"
          />
          <p className="field__hint" id="dica-comboMaxPorSabor">
            1 = não pode repetir sabor. Vazio = sem limite.
          </p>
          {errors.comboMaxPorSabor && (
            <p className="field__error">{errors.comboMaxPorSabor}</p>
          )}
        </div>
      </div>

      <div
        id="campo-comboProdutos"
        className="combo-products"
        role="group"
        aria-labelledby="combo-produtos-title"
        tabIndex={-1}
      >
        <p id="combo-produtos-title">
          <strong>Produtos que o cliente pode escolher</strong> ·{' '}
          {total === 1 ? '1 marcado' : `${total} marcados`}
        </p>
        {errors.comboProdutos && (
          <p className="field__error" role="alert">
            {errors.comboProdutos}
          </p>
        )}
        {groups.length === 0 && (
          <p className="field__hint">
            Cadastre os produtos primeiro, na tela Produtos.
          </p>
        )}
        {groups.map((group) => {
          const ids = group.products.map((item) => item.id)
          const all = ids.every((id) => selected.has(id))
          return (
            <fieldset key={group.id} className="check-list">
              <legend>{group.nome}</legend>
              <button
                type="button"
                className="btn btn--secondary btn--small"
                aria-label={`${all ? 'Desmarcar' : 'Marcar'} todos de ${group.nome}`}
                onClick={() => toggle(ids, !all)}
              >
                {all ? 'Desmarcar todos' : 'Marcar todos'}
              </button>
              <ul>
                {group.products.map((item) => (
                  <li key={item.id} className="field field--check">
                    <input
                      id={`combo-${item.id}`}
                      type="checkbox"
                      checked={selected.has(item.id)}
                      onChange={(event) => toggle([item.id], event.target.checked)}
                    />
                    <label htmlFor={`combo-${item.id}`}>
                      {item.nome}
                      {!item.disponivel && ' (indisponível)'}
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>
          )
        })}
        <p className="field__hint">
          Produto novo não entra sozinho no combo: volte aqui para marcar.
          Produto indisponível some das opções do cliente.
        </p>
      </div>
    </>
  )
}

export default ComboFields
