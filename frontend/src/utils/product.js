import { describeComplements } from './complements.js'

// Regra de negócio: um produto está em promoção quando tem preço
// promocional válido (maior que zero) e MENOR que o preço original.
export function hasActivePromotion(product) {
  const promo = Number(product.precoPromocional)
  return promo > 0 && promo < Number(product.preco)
}

// Preço de uma unidade com os complementos escolhidos. É a mesma conta do
// servidor, que sempre refaz o cálculo ao fechar o pedido.
export function getFinalPrice(product, chosen = []) {
  const size = chosen.find((item) => item.tipo === 'tamanho')
  const base =
    size?.preco ??
    (hasActivePromotion(product) ? product.precoPromocional : product.preco)
  const extra = chosen
    .filter((item) => item.tipo === 'adicional')
    .reduce((sum, item) => sum + item.preco, 0)
  return Math.round((Number(base) + extra) * 100) / 100
}

// Sabores de um combo. Exemplo: "2x Nutella, 3x Ninho"
function describeChoices(choices) {
  return (choices ?? [])
    .map((choice) => `${choice.quantidade}x ${choice.nome}`)
    .join(', ')
}

// Tudo o que o cliente escolheu em um item do carrinho ou do pedido
export function describeDetails(item) {
  return [...describeComplements(item.complementos), describeChoices(item.escolhas)]
    .filter(Boolean)
    .join(' · ')
}

// Percentual de desconto arredondado. Exemplo: de 16 por 13,50 = 16%.
// Retorna 0 quando não há promoção ativa.
export function getDiscountPercent(product) {
  if (!hasActivePromotion(product)) return 0
  const ratio = Number(product.precoPromocional) / Number(product.preco)
  return Math.round((1 - ratio) * 100)
}