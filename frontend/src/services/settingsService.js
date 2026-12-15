import { request } from './api.js'

// IMAGENS DA LOJA (logomarca, banner e ícone da aba).
// Valores padrão: imagens que ficam dentro do projeto (public/images).
// Valores personalizados: enviados pelo painel e guardados no banco de dados,
// então valem para todos os clientes.

export const defaultImages = {
  logo: '/images/logo.png',
  banner: '/images/banner.jpg',
  favicon: '/images/mascote.png',
}

// Cópia local: só evita que a imagem antiga "pisque" ao abrir o site
const CACHE_KEY = 'tutookie:images'
// Versão anterior do site: as imagens ficavam só no navegador do admin
const LEGACY_KEY = 'tutookie:settings'

function readStorage(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    return saved && typeof saved === 'object' ? saved : null
  } catch {
    return null
  }
}

export const readCachedImages = () => readStorage(CACHE_KEY)

export function cacheImages(images) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(images))
  } catch {
    localStorage.removeItem(CACHE_KEY) // sem espaço: segue sem a cópia
  }
}

export function getImages() {
  return request('/loja/imagens')
}

// Imagem vazia = volta para a padrão
export function saveImages(changes) {
  return request('/loja/imagens', { method: 'PUT', body: changes })
}

// Imagens que ficaram só neste navegador (null = não há nenhuma)
export function readLegacyImages() {
  const saved = readStorage(LEGACY_KEY) ?? {}
  const images = Object.fromEntries(
    Object.keys(defaultImages)
      .filter((key) => saved[key])
      .map((key) => [key, saved[key]]),
  )
  return Object.keys(images).length > 0 ? images : null
}

export function clearLegacyImages() {
  localStorage.removeItem(LEGACY_KEY)
}
