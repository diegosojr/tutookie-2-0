import mongoose from 'mongoose'
import { money, parseDecimal } from './number.js'

// Complementos de um produto, em grupos. Cada grupo é de um tipo:
// - "tamanho": a opção define o preço do produto (250 g por 30, 500 g por 55).
//   O cliente escolhe sempre uma, e só pode haver um grupo assim.
// - "adicional": a opção soma ao preço do produto, e pode ser grátis (0).
export const COMPLEMENT_TYPES = ['tamanho', 'adicional']
const MAX_GROUPS = 10
const MAX_OPTIONS = 30
const MAX_PRICE = 9999.99

const text = (value) => (typeof value === 'string' ? value.trim() : '')
const sameName = (a, b) => a.localeCompare(b, 'pt', { sensitivity: 'base' }) === 0

// Mantém o id que já existia, para os carrinhos abertos continuarem valendo
const keepId = (value) =>
  typeof value === 'string' && mongoose.isObjectIdOrHexString(value)
    ? { _id: value }
    : {}

// Lê os grupos enviados pelo painel. Devolve { groups } ou { error }.
export function parseComplements(value) {
  if (value === null) return { groups: [] }
  if (!Array.isArray(value) || value.length > MAX_GROUPS) {
    return { error: `Cadastre no máximo ${MAX_GROUPS} grupos de complementos.` }
  }

  const groups = []
  for (const item of value) {
    const nome = text(item?.nome)
    if (!nome || nome.length > 40)
      return { error: 'Dê um nome de até 40 letras para cada grupo. Exemplo: Tamanho.' }
    if (groups.some((group) => sameName(group.nome, nome)))
      return { error: `Há dois grupos com o nome "${nome}".` }
    if (!COMPLEMENT_TYPES.includes(item.tipo))
      return { error: `O tipo do grupo "${nome}" não é válido.` }

    const isSize = item.tipo === 'tamanho'
    if (isSize && groups.some((group) => group.tipo === 'tamanho'))
      return { error: 'O produto só pode ter um grupo de tamanhos.' }
    if (!Array.isArray(item.opcoes) || item.opcoes.length === 0)
      return { error: `Cadastre pelo menos uma opção em "${nome}".` }
    if (item.opcoes.length > MAX_OPTIONS)
      return { error: `Cadastre no máximo ${MAX_OPTIONS} opções em "${nome}".` }

    const opcoes = []
    for (const option of item.opcoes) {
      const optionName = text(option?.nome)
      if (!optionName || optionName.length > 60)
        return { error: `Em "${nome}", dê um nome de até 60 letras para cada opção.` }
      if (opcoes.some((other) => sameName(other.nome, optionName)))
        return { error: `Em "${nome}", a opção "${optionName}" está repetida.` }

      const price = parseDecimal(option.preco) ?? (isSize ? Number.NaN : 0)
      if (!(price >= (isSize ? 0.01 : 0) && price <= MAX_PRICE))
        return {
          error: isSize
            ? `Em "${nome}", informe o preço de "${optionName}". Exemplo: 55,00.`
            : `Em "${nome}", digite um valor válido para "${optionName}", ou deixe vazio se for grátis.`,
        }
      opcoes.push({ ...keepId(option.id), nome: optionName, preco: money(price) })
    }

    groups.push({
      ...keepId(item.id),
      nome,
      tipo: item.tipo,
      obrigatorio: isSize || item.obrigatorio === true,
      variasOpcoes: !isSize && item.variasOpcoes === true,
      opcoes,
    })
  }
  return { groups }
}

// Confere as opções que o cliente marcou (lista de ids). Devolve { error } ou
// { chosen, sizePrice, extra }: sizePrice é null se o produto não tem tamanhos.
export function chooseComplements(product, ids) {
  const REDO = 'Remova o item do carrinho e adicione de novo.'
  const remaining = new Set(ids)
  const chosen = []
  let sizePrice = null
  let extra = 0

  for (const group of product.complementos ?? []) {
    const options = group.opcoes.filter((option) => remaining.delete(String(option._id)))
    if (options.length === 0 && group.obrigatorio)
      return { error: `Escolha "${group.nome}" no produto "${product.nome}". ${REDO}` }
    if (options.length > 1 && !group.variasOpcoes)
      return { error: `Escolha só uma opção de "${group.nome}" no produto "${product.nome}". ${REDO}` }

    for (const option of options) {
      if (group.tipo === 'tamanho') sizePrice = option.preco
      else extra += option.preco
      chosen.push({
        grupo: group.nome,
        nome: option.nome,
        tipo: group.tipo,
        preco: option.preco,
      })
    }
  }
  if (remaining.size > 0)
    return { error: `Uma opção escolhida não faz mais parte do produto "${product.nome}". ${REDO}` }

  return { chosen, sizePrice, extra }
}
