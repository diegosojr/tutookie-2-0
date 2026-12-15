import { useCallback, useEffect, useMemo, useState } from 'react'
import { CartContext } from './CartContext.js'
import { getProductById } from '../services/productService.js'
import { refreshCartItem } from '../utils/cart.js'
import { getFinalPrice } from '../utils/product.js'

const CART_KEY = 'tutookie:cart'
const MAX_QUANTITY = 50

const money = (value) => Math.round(Number(value) * 100) / 100

// Lê o carrinho salvo no navegador (e descarta qualquer coisa inválida).
function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY))
    if (!Array.isArray(saved)) return []
    return saved
      .filter(
        (item) =>
          item && typeof item.productId === 'string' && item.quantidade > 0,
      )
      .map((item) => ({
        ...item,
        key: item.key ?? item.productId,
        escolhas: item.escolhas ?? [],
        complementos: item.complementos ?? [],
      }))
  } catch {
    return []
  }
}

function saveCart(items) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(items))
    return true
  } catch {
    return false
  }
}

// O mesmo produto com sabores ou complementos diferentes ocupa outra linha
const buildKey = (productId, choices, complements) =>
  [
    productId,
    ...choices.map((c) => `${c.produtoId}:${c.quantidade}`).sort(),
    ...complements.map((c) => c.opcaoId).sort(),
  ].join('|')

const clampQuantity = (value) =>
  Math.min(Math.max(Math.trunc(Number(value)) || 1, 1), MAX_QUANTITY)

// Guarda os itens do carrinho e disponibiliza as ações para o site todo.
export function CartProvider({ children }) {
  const [items, setItems] = useState(() => readCart())

  // Salva o carrinho a cada mudança (ele continua ao recarregar a página)
  useEffect(() => {
    saveCart(items)
  }, [items])

  // "choices" são os sabores do combo; "complements", o tamanho e os
  // complementos do produto
  const addItem = useCallback((product, quantity = 1, choices = [], complements = []) => {
    const key = buildKey(product.id, choices, complements)
    // Guardamos só o necessário (sem a imagem) para não lotar o armazenamento.
    // O preço final é sempre recalculado pelo servidor ao fechar o pedido.
    const details = {
      nome: product.nome,
      preco: getFinalPrice(product, complements),
      complementos: complements,
      porEncomenda: Boolean(product.porEncomenda),
      antecedenciaHoras: Number(product.antecedenciaHoras) || 0,
      problema: '',
    }

    setItems((current) => {
      const found = current.find((item) => item.key === key)

      if (found) {
        return current.map((item) =>
          item.key === key
            ? {
                ...item,
                ...details,
                quantidade: clampQuantity(item.quantidade + quantity),
              }
            : item,
        )
      }

      return [
        ...current,
        {
          key,
          productId: product.id,
          escolhas: choices,
          ...details,
          quantidade: clampQuantity(quantity),
        },
      ]
    })
  }, [])

  const setQuantity = useCallback((key, quantity) => {
    setItems((current) =>
      current.map((item) =>
        item.key === key
          ? { ...item, quantidade: clampQuantity(quantity) }
          : item,
      ),
    )
  }, [])

  const removeItem = useCallback((key) => {
    setItems((current) => current.filter((item) => item.key !== key))
  }, [])

  const clear = useCallback(() => setItems([]), [])

  // Confere com a loja: preço novo, produto indisponível ou opção que mudou.
  // Sem conexão, o carrinho fica como está.
  const refreshCart = useCallback(async () => {
    const ids = [...new Set(readCart().map((item) => item.productId))]
    const found = new Map()
    await Promise.all(
      ids.map((id) =>
        getProductById(id)
          .then((product) => found.set(id, product))
          .catch(() => {}),
      ),
    )
    setItems((current) =>
      current.map((item) =>
        found.has(item.productId)
          ? refreshCartItem(item, found.get(item.productId))
          : item,
      ),
    )
  }, [])

  const value = useMemo(
    () => ({
      items,
      count: items.reduce((sum, item) => sum + item.quantidade, 0),
      subtotal: money(
        items.reduce((sum, item) => sum + item.preco * item.quantidade, 0),
      ),
      maxQuantity: MAX_QUANTITY,
      requiresSchedule: items.some((item) => item.porEncomenda),
      scheduleLeadHours: items.reduce(
        (max, item) =>
          item.porEncomenda ? Math.max(max, item.antecedenciaHoras || 0) : max,
        0,
      ),
      addItem,
      setQuantity,
      removeItem,
      clear,
      refreshCart,
      hasProblems: items.some((item) => item.problema),
    }),
    [items, addItem, setQuantity, removeItem, clear, refreshCart],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}