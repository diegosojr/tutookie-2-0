import { newComplement, newOption } from '../utils/complements.js'

// Tamanhos e complementos no cadastro do produto. Tamanho: cada opção tem o
// próprio preço. Complemento: grátis ou somado ao preço do produto.
function ComplementFields({ groups, error, onChange }) {
  const hasSizes = groups.some((group) => group.tipo === 'tamanho')

  const changeGroup = (key, changes) =>
    onChange(
      groups.map((group) => (group.key === key ? { ...group, ...changes } : group)),
    )

  const changeOption = (group, key, changes) =>
    changeGroup(group.key, {
      opcoes: group.opcoes.map((option) =>
        option.key === key ? { ...option, ...changes } : option,
      ),
    })

  return (
    <div
      id="campo-complementos"
      className="complements"
      role="group"
      aria-labelledby="complementos-title"
      tabIndex={-1}
    >
      <p id="complementos-title">
        <strong>Tamanhos e complementos</strong> (opcional)
      </p>
      <p className="field__hint">
        Tamanhos: cada opção tem o próprio preço, como 250 g e 500 g.
        Complementos: grátis ou somados ao preço, como cobertura ou embalagem.
      </p>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}

      {groups.map((group) => {
        const isSize = group.tipo === 'tamanho'
        const id = `grupo-${group.key}`
        return (
          <fieldset key={group.key} className="complement">
            <legend>{isSize ? 'Tamanhos' : 'Complementos'}</legend>

            <div className="field">
              <label htmlFor={id}>Nome que o cliente vê</label>
              <input
                id={id}
                type="text"
                maxLength={40}
                value={group.nome}
                placeholder={isSize ? 'Tamanho' : 'Cobertura'}
                onChange={(event) => changeGroup(group.key, { nome: event.target.value })}
              />
            </div>

            <div className="complement__options">
              {group.opcoes.map((option, index) => (
                <div key={option.key} className="complement__option">
                  <div className="field">
                    <label htmlFor={`${id}-nome-${option.key}`}>
                      Opção {index + 1}
                    </label>
                    <input
                      id={`${id}-nome-${option.key}`}
                      type="text"
                      maxLength={60}
                      value={option.nome}
                      placeholder={isSize ? '500 g' : 'Calda de Nutella'}
                      onChange={(event) =>
                        changeOption(group, option.key, { nome: event.target.value })
                      }
                    />
                  </div>
                  <div className="field">
                    <label htmlFor={`${id}-preco-${option.key}`}>
                      {isSize ? 'Preço (R$)' : 'Soma (R$)'}
                    </label>
                    <input
                      id={`${id}-preco-${option.key}`}
                      type="text"
                      inputMode="decimal"
                      value={option.preco}
                      placeholder={isSize ? '55,00' : 'Grátis'}
                      onChange={(event) =>
                        changeOption(group, option.key, { preco: event.target.value })
                      }
                    />
                  </div>
                  <button
                    type="button"
                    className="complement__remove"
                    aria-label={`Remover a opção ${option.nome || index + 1}`}
                    disabled={group.opcoes.length === 1}
                    onClick={() =>
                      changeGroup(group.key, {
                        opcoes: group.opcoes.filter((other) => other.key !== option.key),
                      })
                    }
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            {isSize ? (
              <p className="field__hint">O cliente escolhe sempre um.</p>
            ) : (
              <>
                <div className="field field--check">
                  <input
                    id={`${id}-obrigatorio`}
                    type="checkbox"
                    checked={group.obrigatorio}
                    onChange={(event) =>
                      changeGroup(group.key, { obrigatorio: event.target.checked })
                    }
                  />
                  <label htmlFor={`${id}-obrigatorio`}>
                    O cliente é obrigado a escolher
                  </label>
                </div>
                <div className="field field--check">
                  <input
                    id={`${id}-varias`}
                    type="checkbox"
                    checked={group.variasOpcoes}
                    onChange={(event) =>
                      changeGroup(group.key, { variasOpcoes: event.target.checked })
                    }
                  />
                  <label htmlFor={`${id}-varias`}>Pode marcar mais de uma opção</label>
                </div>
              </>
            )}

            <div className="complement__actions">
              <button
                type="button"
                className="btn btn--secondary btn--small"
                onClick={() =>
                  changeGroup(group.key, { opcoes: [...group.opcoes, newOption()] })
                }
              >
                + Opção
              </button>
              <button
                type="button"
                className="link-button"
                onClick={() => onChange(groups.filter((other) => other.key !== group.key))}
              >
                Remover {isSize ? 'tamanhos' : 'este grupo'}
              </button>
            </div>
          </fieldset>
        )
      })}

      <div className="complement__actions">
        {!hasSizes && (
          <button
            type="button"
            className="btn btn--secondary btn--small"
            onClick={() => onChange([newComplement('tamanho'), ...groups])}
          >
            + Tamanhos
          </button>
        )}
        <button
          type="button"
          className="btn btn--secondary btn--small"
          onClick={() => onChange([...groups, newComplement('adicional')])}
        >
          + Complementos
        </button>
      </div>
    </div>
  )
}

export default ComplementFields
