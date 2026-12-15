import { useContext } from 'react'
import { StoreContext } from '../contexts/StoreContext.js'

// Atalho para os dados da loja: const { status, images } = useStore()
export function useStore() {
  const context = useContext(StoreContext)
  if (!context) {
    throw new Error('useStore deve ser usado dentro de um StoreProvider.')
  }
  return context
}
