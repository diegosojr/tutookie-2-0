import { formatPrice } from './format.js'
import { parsePrice, priceToInput } from './productValidation.js'

// TAMANHOS E COMPLEMENTOS DO PRODUTO
// tipo "tamanho": a opção define o preço. tipo "adicional": soma ao preço.

// ---------- Cadastro no painel ----------
let lastKey = 0
const nextKey = () => `n${(lastKey += 1)}`

export const newOption = () => ({ key: nextKey(), nome: '', preco: '' })

export const newComplement = (tipo) => ({
  key: nextKey(),
  nome: tipo === 'tamanho' ? 'Tamanho' : '',
  tipo,
  obrigatorio: tipo === 'tamanho',
  variasOpcoes: false,
  opcoes: tipo === 'tamanho' ? [newOption(), newOption()] : [newOption()],
})

// Da API para os campos do formulário
export const complementsToForm = (groups) =>
  (groups ?? []).map((group) => ({
    ...group,
    key: group.id,
    opcoes: group.opcoes.map((option) => ({
      ...option,
      key: option.id,
      preco:
        group.tipo === 'adicional' && option.preco === 0
          ? ''
          : priceToInput(option.preco),
    })),
  }))

// Do formulário para a API
export const complementsToApi = (groups) =>
  groups.map(({ id, nome, tipo, obrigatorio, variasOpcoes, opcoes }) => ({
    id,
    nome: nome.trim(),
    tipo,
    obrigatorio,
    variasOpcoes,
    opcoes: opcoes.map((option) => ({
      id: option.id,
      nome: option.nome.trim(),
      preco: parsePrice(option.preco) ?? 0,
    })),
  }))

// Devolve a mensagem do primeiro problema, ou vazio se estiver tudo certo
export function validateComplements(groups) {
  for (const group of groups) {
    const name = group.nome.trim()
    if (!name) return 'Dê um nome para cada grupo. Exemplo: Tamanho.'
    for (const option of group.opcoes) {
      const optionName = option.nome.trim()
      if (!optionName)
        return `Em "${name}", preencha o nome de todas as opções ou remova as vazias.`
      const price = parsePrice(option.preco)
      if (group.tipo === 'tamanho' && !(price > 0))
        return `Em "${name}", informe o preço de "${optionName}". Exemplo: 55,00.`
      if (price !== null && !(price >= 0 && price <= 9999.99))
        return `Em "${name}", digite um valor válido para "${optionName}", ou deixe vazio se for grátis.`
    }
  }
  return ''
}

// ---------- Loja ----------
export const getSizes = (product) =>
  product.complementos?.find((group) => group.tipo === 'tamanho')?.opcoes ?? []

// O preço muda conforme o tamanho? (a loja mostra "A partir de")
export const hasPriceRange = (product) =>
  new Set(getSizes(product).map((option) => option.preco)).size > 1

// Textos do que o cliente escolheu, um por grupo.
// Exemplo: ["Tamanho: 500 g", "Cobertura: Nutella (+ R$ 5,00)"]
export function describeComplements(chosen) {
  const groups = new Map()
  for (const { grupo, nome, tipo, preco } of chosen ?? []) {
    const price =
      tipo === 'adicional' && preco > 0 ? ` (+ ${formatPrice(preco)})` : ''
    groups.set(grupo, [...(groups.get(grupo) ?? []), `${nome}${price}`])
  }
  return [...groups].map(([group, names]) => `${group}: ${names.join(', ')}`)
}
