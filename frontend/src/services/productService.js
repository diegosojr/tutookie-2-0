import { request } from './api.js'
import { getDemoFlags } from './demoFlags.js'


function buildQuery(params = {}) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value))
    }
  }
  const text = query.toString()
  return text ? `?${text}` : ''
}

function emptyDemoActive() {
  const flags = getDemoFlags()
  return flags.empty && !flags.error
}

async function getOrNull(path) {
  try {
    return await request(path)
  } catch (error) {
    if (error.status === 404) return null
    throw error
  }
}


export async function listProducts(params) {
  if (emptyDemoActive()) {
    return { data: [], page: 1, limit: params?.limite ?? 8, total: 0, totalPages: 1 }
  }
  return request(`/produtos${buildQuery(params)}`)
}

export function getProductById(id) {
  return getOrNull(`/produtos/${encodeURIComponent(id)}`)
}

export function createProduct(data) {
  return request('/produtos', { method: 'POST', body: data })
}

export function updateProduct(id, data) {
  return request(`/produtos/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: data,
  })
}

export function deleteProduct(id) {
  return request(`/produtos/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

// ids na ordem em que devem aparecer na loja
export function reorderProducts(ids) {
  return request('/produtos/ordem', { method: 'PUT', body: { ids } })
}

export async function getProductStats() {
  const categories = await request('/categorias')

  if (emptyDemoActive()) {
    return { total: 0, available: 0, onSale: 0, categories: categories.length }
  }

  const [all, available, onSale] = await Promise.all([
    request('/produtos?limite=1'),
    request('/produtos?limite=1&disponivel=sim'),
    request('/produtos?limite=1&promo=1'),
  ])

  return {
    total: all.total,
    available: available.total,
    onSale: onSale.total,
    categories: categories.length,
  }
}



export function listCategories() {
  return request('/categorias')
}

export function getCategoryById(id) {
  return getOrNull(`/categorias/${encodeURIComponent(id)}`)
}

export function createCategory(data) {
  return request('/categorias', { method: 'POST', body: data })
}

export function updateCategory(id, data) {
  return request(`/categorias/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: data,
  })
}

export function reorderCategories(ids) {
  return request('/categorias/ordem', { method: 'PUT', body: { ids } })
}

export function deleteCategory(id) {
  return request(`/categorias/${encodeURIComponent(id)}`, { method: 'DELETE' })
}