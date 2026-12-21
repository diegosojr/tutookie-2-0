import mongoose from 'mongoose'
import Product from '../models/Product.js'
import { chooseComplements } from './complements.js'
import { money } from './number.js'

const MAX_QUANTITY = 50
export const MAX_ADMIN_QUANTITY = 999

const isId = (value) =>
  typeof value === 'string' && mongoose.isObjectIdOrHexString(value)

// Promoção válida: preço promocional maior que zero e menor que o preço.
function hasPromotion(product) {
  const promo = Number(product.precoPromocional)
  return promo > 0 && promo < Number(product.preco)
}

const COMBO_CHANGED = 'Atualize o carrinho e monte o combo de novo.'

// Confere os sabores de um combo. Devolve { choices } ou { error }.
function readChoices(value) {
  if (value === undefined || value === null) return { choices: new Map() }
  if (!Array.isArray(value) || value.length > 100) return { error: true }
  const choices = new Map()
  for (const choice of value) {
    const quantity = Number(choice?.quantidade)
    if (!isId(choice?.produtoId) || !Number.isInteger(quantity) || quantity < 1) {
      return { error: true }
    }
    choices.set(choice.produtoId, (choices.get(choice.produtoId) ?? 0) + quantity)
  }
  return { choices }
}

// Ids das opções de complemento marcadas. Devolve null se a lista for inválida.
function readComplementIds(value) {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value) || value.length > 100 || !value.every(isId)) return null
  return [...new Set(value.map((id) => id.toLowerCase()))].sort()
}

// Confere se os sabores respeitam as regras do combo cadastradas no painel
function checkCombo(product, choices, byId, admin) {
  const { quantidade, maxPorSabor, produtos } = product.combo
  const allowed = new Set(produtos.map(String))
  let total = 0

  for (const [id, quantity] of choices) {
    const option = byId.get(id)
    if (!allowed.has(id) || !option || option.combo) {
      return `Um sabor escolhido não faz mais parte do "${product.nome}". ${COMBO_CHANGED}`
    }
    if (!option.disponivel && !admin) {
      return `O sabor "${option.nome}" não está disponível. ${COMBO_CHANGED}`
    }
    if (maxPorSabor > 0 && quantity > maxPorSabor) {
      return `No "${product.nome}", escolha no máximo ${maxPorSabor} do mesmo sabor. ${COMBO_CHANGED}`
    }
    total += quantity
  }
  if (total !== quantidade) {
    return `Escolha exatamente ${quantidade} itens no "${product.nome}". ${COMBO_CHANGED}`
  }
  return null
}

// Transforma os itens enviados pelo site em linhas do pedido, com os preços
// do banco. Devolve { error } se houver problema em algum item.
// "admin": a loja pode lançar produto indisponível e quantidades maiores.
export async function buildLines(itens, { admin = false } = {}) {
  const maxQuantity = admin ? MAX_ADMIN_QUANTITY : MAX_QUANTITY
  if (!Array.isArray(itens) || itens.length === 0) {
    return { error: 'Seu carrinho está vazio.' }
  }
  if (itens.length > 30) {
    return { error: 'O pedido pode ter no máximo 30 produtos diferentes.' }
  }

  // Junta repetidos e confere quantidades. Combos com sabores diferentes e
  // produtos com complementos diferentes ficam em linhas separadas.
  const wanted = new Map()
  for (const item of itens) {
    const quantity = Number(item?.quantidade)
    if (
      !isId(item?.produtoId) ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > maxQuantity
    ) {
      return { error: `Há um item inválido no carrinho (quantidade de 1 a ${maxQuantity}).` }
    }
    const { choices, error } = readChoices(item.escolhas)
    if (error) return { error: 'Há um combo inválido no carrinho.' }
    const complements = readComplementIds(item.complementos)
    if (!complements) return { error: 'Há um complemento inválido no carrinho.' }

    const key = [
      item.produtoId,
      ...[...choices].map(([id, amount]) => `${id}:${amount}`).sort(),
      ...complements,
    ].join('|')
    const previous = wanted.get(key)?.quantity ?? 0
    wanted.set(key, {
      productId: item.produtoId,
      choices,
      complements,
      quantity: Math.min(previous + quantity, maxQuantity),
    })
  }

  const ids = new Set()
  for (const { productId, choices } of wanted.values()) {
    ids.add(productId)
    for (const id of choices.keys()) ids.add(id)
  }
  const products = await Product.find({ _id: { $in: [...ids] } }).select('-imagem')
  const byId = new Map(products.map((product) => [String(product._id), product]))

  const lines = []
  let mustSchedule = false // algum produto é sob encomenda?
  let leadHours = 0 // maior antecedência exigida no carrinho

  function requireLead(product) {
    if (!product.porEncomenda) return
    mustSchedule = true
    leadHours = Math.max(leadHours, Number(product.antecedenciaHoras) || 0)
  }

  for (const { productId, choices, complements, quantity } of wanted.values()) {
    const product = byId.get(productId)
    if (!product) {
      return {
        error: 'Um dos produtos do carrinho não existe mais. Atualize o carrinho.',
      }
    }
    if (!product.disponivel && !admin) {
      return { error: `O produto "${product.nome}" não está disponível no momento.` }
    }
    if (product.combo) {
      const error = checkCombo(product, choices, byId, admin)
      if (error) return { error }
    }
    const chosen = product.combo
      ? [...choices].map(([id, amount]) => ({ option: byId.get(id), amount }))
      : []

    const extras = chooseComplements(product, complements)
    if (extras.error) return { error: extras.error }

    requireLead(product)
    for (const { option } of chosen) requireLead(option)

    const base =
      extras.sizePrice ??
      (hasPromotion(product) ? product.precoPromocional : product.preco)
    const unit = money(base + extras.extra)
    lines.push({
      produto: product._id,
      categoria: product.categoria, // usada só para conferir o cupom
      nome: product.nome,
      precoUnitario: unit,
      quantidade: quantity,
      subtotal: money(unit * quantity),
      escolhas: chosen.map(({ option, amount }) => ({
        produto: option._id,
        nome: option.nome,
        quantidade: amount,
      })),
      complementos: extras.chosen,
    })
  }

  return {
    lines,
    subtotal: money(lines.reduce((sum, line) => sum + line.subtotal, 0)),
    mustSchedule,
    leadHours,
  }
}
