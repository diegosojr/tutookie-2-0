import { getFinalPrice } from './product.js'

const CHANGED = 'As opções deste produto mudaram. Remova e escolha de novo.'
const COMBO_CHANGED = 'Este combo mudou. Remova e monte de novo.'

// Sabores escolhidos, com os dados atuais. Null se o combo não vale mais.
function refreshChoices(item, combo) {
  const options = item.escolhas.map((choice) => ({
    choice,
    option: combo.opcoes.find((option) => option.id === choice.produtoId),
  }))
  const total = item.escolhas.reduce((sum, choice) => sum + choice.quantidade, 0)
  const valid =
    total === combo.quantidade &&
    options.every(
      ({ choice, option }) =>
        option && (!combo.maxPorSabor || choice.quantidade <= combo.maxPorSabor),
    )
  return valid ? options : null
}

// Complementos escolhidos, com os preços atuais. Null se não valem mais.
function refreshComplements(item, groups) {
  const chosen = []
  for (const group of groups) {
    const options = group.opcoes.filter((option) =>
      item.complementos.some((complement) => complement.opcaoId === option.id),
    )
    if (group.obrigatorio && options.length === 0) return null
    if (!group.variasOpcoes && options.length > 1) return null
    for (const option of options) {
      chosen.push({
        opcaoId: option.id,
        grupo: group.nome,
        nome: option.nome,
        tipo: group.tipo,
        preco: option.preco,
      })
    }
  }
  return chosen.length === item.complementos.length ? chosen : null
}

// Atualiza um item do carrinho com os dados atuais do produto (null = saiu da
// loja). "problema" explica por que o item não pode mais ser comprado.
export function refreshCartItem(item, product) {
  if (!product) {
    return { ...item, problema: 'Este produto saiu da loja. Remova para continuar.' }
  }
  if (!product.disponivel) {
    return { ...item, problema: 'Produto indisponível no momento. Remova para continuar.' }
  }

  let sources = [product]
  let choices = []
  if (product.combo) {
    const options = refreshChoices(item, product.combo)
    if (!options) return { ...item, problema: COMBO_CHANGED }
    choices = options.map(({ choice, option }) => ({ ...choice, nome: option.nome }))
    sources = [product, ...options.map(({ option }) => option)]
  } else if (item.escolhas.length > 0) {
    return { ...item, problema: CHANGED }
  }

  const complements = refreshComplements(item, product.complementos)
  if (!complements) return { ...item, problema: CHANGED }

  const ordered = sources.filter((source) => source.porEncomenda)
  return {
    ...item,
    nome: product.nome,
    preco: getFinalPrice(product, complements),
    escolhas: choices,
    complementos: complements,
    porEncomenda: ordered.length > 0,
    antecedenciaHoras: Math.max(
      0,
      ...ordered.map((source) => Number(source.antecedenciaHoras) || 0),
    ),
    problema: '',
  }
}
