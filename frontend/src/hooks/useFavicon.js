import { useEffect } from 'react'
import { useStore } from './useStore.js'

// Troca o ícone da aba do navegador.
function applyFavicon(favicon) {
  let link = document.querySelector('link[rel~="icon"]')

  if (!link) {
    link = document.createElement('link')
    link.rel = 'icon'
    document.head.appendChild(link)
  }

  link.type = favicon ? 'image/png' : ''
  link.href = favicon || 'data:,'
}

// Aplica o ícone da loja (o padrão ou o enviado pelo painel).
export function useFavicon() {
  const { images } = useStore()

  useEffect(() => {
    applyFavicon(images.favicon)
  }, [images.favicon])
}