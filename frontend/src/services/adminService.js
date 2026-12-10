import { request } from './api.js'

// Chamadas do painel administrativo: bairros, pedidos e dados da loja.
// (A lista de bairros e a leitura da loja estão em orderService.js.)

// Transforma { status: 'novo', pagina: 2 } em "?status=novo&pagina=2" (ignora vazios).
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

// ---------- Bairros ----------
export function createNeighborhood(data) {
  return request('/bairros', { method: 'POST', body: data })
}

export function updateNeighborhood(id, data) {
  return request(`/bairros/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: data,
  })
}

export function deleteNeighborhood(id) {
  return request(`/bairros/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

// ---------- Pedidos ----------
// Devolve { data, page, limit, total, totalPages }
export function listOrders(params) {
  return request(`/pedidos${buildQuery(params)}`)
}

// Devolve null quando o pedido não existe
export async function getOrderById(id) {
  try {
    return await request(`/pedidos/${encodeURIComponent(id)}`)
  } catch (error) {
    if (error.status === 404) return null
    throw error
  }
}

export function updateOrderStatus(id, status) {
  return request(`/pedidos/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { status },
  })
}

// Quantos pedidos estão com status "novo" (indicador do Dashboard)
export async function getNewOrdersCount() {
  const data = await request('/pedidos?status=novo&limite=1')
  return data.total
}

// ---------- Dados da loja ----------
export function updateStore(data) {
  return request('/loja', { method: 'PUT', body: data })
}