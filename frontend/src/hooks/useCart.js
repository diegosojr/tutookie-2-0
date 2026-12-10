import { useContext } from 'react'
import { CartContext } from '../contexts/CartContext.js'

// Atalho para usar o carrinho em qualquer componente:
// const { items, count, addItem } = useCart()
export function useCart() {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart deve ser usado dentro de um CartProvider.')
  }
  return context
}