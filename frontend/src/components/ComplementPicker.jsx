import { useState } from 'react'
import { formatPrice } from '../utils/format.js'
import { getFinalPrice } from '../utils/product.js'

function optionPrice(group, option) {
  if (group.tipo === 'tamanho') return formatPrice(option.preco)
  return option.preco > 0 ? `+ ${formatPrice(option.preco)}` : 'Grátis'
}

function ruleText(group) {
  if (group.variasOpcoes)
    return group.obrigatorio ? 'Escolha uma ou mais' : 'Opcional · pode marcar mais de uma'
  return group.obrigatorio ? 'Escolha uma' : 'Opcional · escolha uma'
}

// O cliente escolhe o tamanho e os complementos do produto.
function ComplementPicker({ product, onAdd, actionLabel = 'Adicionar ao carrinho' }) {
  const groups = product.complementos
  // { idDoGrupo: [ids marcados] }. Opção única e obrigatória já vem marcada.
  const [selected, setSelected] = useState(() =>
    Object.fromEntries(
      groups.map((group) => [
        group.id,
        group.obrigatorio && group.opcoes.length === 1 ? [group.opcoes[0].id] : [],
      ]),
    ),
  )
  const [missingId, setMissingId] = useState(null)

  const chosen = groups.flatMap((group) =>
    group.opcoes
      .filter((option) => selected[group.id].includes(option.id))
      .map((option) => ({
        opcaoId: option.id,
        grupo: group.nome,
        nome: option.nome,
        tipo: group.tipo,
        preco: option.preco,
      })),
  )
  const missing = groups.find(
    (group) => group.obrigatorio && selected[group.id].length === 0,
  )

  function select(group, ids) {
    setSelected((current) => ({ ...current, [group.id]: ids }))
    setMissingId(null)
  }

  function handleAdd() {
    if (missing) {
      setMissingId(missing.id)
      document.getElementById(`opcao-${missing.opcoes[0].id}`)?.focus()
      return
    }
    onAdd(product, [], chosen)
  }

  return (
    <div className="picker">
      {groups.map((group) => {
        const marked = selected[group.id]
        const canSkip = !group.variasOpcoes && !group.obrigatorio
        return (
          <fieldset
            key={group.id}
            className={`picker__group${missingId === group.id ? ' is-missing' : ''}`}
          >
            <legend>{group.nome}</legend>
            <p className="field__hint">{ruleText(group)}</p>
            {missingId === group.id && (
              <p className="field__error" role="alert">
                Escolha uma opção de {group.nome}.
              </p>
            )}
            {canSkip && (
              <label className="picker__option">
                <input
                  type="radio"
                  name={`grupo-${group.id}`}
                  checked={marked.length === 0}
                  onChange={() => select(group, [])}
                />
                <span>Não quero</span>
              </label>
            )}
            {group.opcoes.map((option) => (
              <label key={option.id} className="picker__option">
                <input
                  id={`opcao-${option.id}`}
                  type={group.variasOpcoes ? 'checkbox' : 'radio'}
                  name={`grupo-${group.id}`}
                  checked={marked.includes(option.id)}
                  onChange={(event) => {
                    if (!group.variasOpcoes) select(group, [option.id])
                    else if (event.target.checked) select(group, [...marked, option.id])
                    else select(group, marked.filter((id) => id !== option.id))
                  }}
                />
                <span>{option.nome}</span>
                <strong>{optionPrice(group, option)}</strong>
              </label>
            ))}
          </fieldset>
        )
      })}

      <button type="button" className="btn" onClick={handleAdd}>
        {actionLabel}
        {!missing && ` · ${formatPrice(getFinalPrice(product, chosen))}`}
      </button>
    </div>
  )
}

export default ComplementPicker
