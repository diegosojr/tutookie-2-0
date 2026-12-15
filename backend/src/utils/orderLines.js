import mongoose from 'mongoose'
import Product from '../models/Product.js'
import { money } from './number.js'

const isId = (value) =>
  typeof value === 'string' && mongoose.isObjectIdOrHexString(value)

// Promoção válida: preço promocional maior que zero e menor que o preço.
function hasPromotion(product) {
  const promo = Number(product.precoPromocional)
  return promo > 0 && promo < Number(product.preco)
}

// Transforma os itens enviados pelo site em linhas do pedido, com os preços
// do banco. Devolve { error } se houver problema em algum item.
export async function buildLines(itens) {
  if (!Array.isArray(itens) || itens.length === 0) {
    return { error: 'Seu carrinho está vazio.' }
  }
  if (itens.length > 30) {
    return { error: 'O pedido pode ter no máximo 30 produtos diferentes.' }
  }

  // Junta repetidos e confere quantidades
  const wanted = new Map()
  for (const item of itens) {
    const quantity = Number(item?.quantidade)
    if (
      !isId(item?.produtoId) ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 50
    ) {
      return { error: 'Há um item inválido no carrinho (quantidade de 1 a 50).' }
    }
    wanted.set(
      item.produtoId,
      Math.min((wanted.get(item.produtoId) ?? 0) + quantity, 50),
    )
  }

  const products = await Product.find({ _id: { $in: [...wanted.keys()] } }).select(
    '-imagem',
  )
  const byId = new Map(products.map((product) => [String(product._id), product]))

  const lines = []
  let mustSchedule = false // algum produto é sob encomenda?
  let leadHours = 0 // maior antecedência exigida no carrinho

  for (const [productId, quantity] of wanted) {
    const product = byId.get(productId)
    if (!product) {
      return {
        error: 'Um dos produtos do carrinho não existe mais. Atualize o carrinho.',
      }
    }
    if (!product.disponivel) {
      return { error: `O produto "${product.nome}" não está disponível no momento.` }
    }
    if (product.porEncomenda) {
      mustSchedule = true
      leadHours = Math.max(leadHours, Number(product.antecedenciaHoras) || 0)
    }

    const unit = money(
      hasPromotion(product) ? product.precoPromocional : product.preco,
    )
    lines.push({
      produto: product._id,
      categoria: product.categoria, // usada só para conferir o cupom
      nome: product.nome,
      precoUnitario: unit,
      quantidade: quantity,
      subtotal: money(unit * quantity),
    })
  }

  return {
    lines,
    subtotal: money(lines.reduce((sum, line) => sum + line.subtotal, 0)),
    mustSchedule,
    leadHours,
  }
}
