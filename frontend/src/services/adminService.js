import { request } from './api.js'
import { renewToken } from './session.js'

// Chamadas do painel administrativo: bairros, pedidos, cupons e dados da loja.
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
// Devolve { data, page, limit, total, totalPages, resumo, bairros }
export function listOrders(params) {
  return request(`/pedidos${buildQuery(params)}`)
}

// Baixa a planilha (CSV) com todos os pedidos filtrados
export async function downloadOrders(params) {
  const file = await request(`/pedidos/exportar${buildQuery(params)}`, {
    as: 'blob',
  })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = 'pedidos-tutookie.csv'
  link.click()
  URL.revokeObjectURL(url)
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

// Pedido lançado pela loja
export function createManualOrder(data) {
  return request('/pedidos/manual', { method: 'POST', body: data })
}

export function editOrder(id, data) {
  return request(`/pedidos/${encodeURIComponent(id)}`, { method: 'PUT', body: data })
}

// "statusAtual" (opcional): só muda se o pedido ainda estiver nesse status
export function updateOrderStatus(id, status, statusAtual) {
  return request(`/pedidos/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { status, statusAtual },
  })
}

export function updateOrderPayment(id, pago) {
  return request(`/pedidos/${encodeURIComponent(id)}/pagamento`, {
    method: 'PATCH',
    body: { pago },
  })
}

// Pedidos esperando resposta e a fila de impressão: { total, novos, impressao }
export async function getOrderAlerts() {
  const { token, ...alerts } = await request('/pedidos/alertas')
  if (token) renewToken(token)
  return alerts
}

// Tira o pedido da fila de impressão. Devolve null se outro computador já pegou.
export async function takeFromPrintQueue(id) {
  try {
    return await request(`/pedidos/${encodeURIComponent(id)}/imprimir`, {
      method: 'POST',
    })
  } catch (error) {
    if (error.status === 409 || error.status === 404) return null
    throw error
  }
}

// Quantos pedidos estão com status "novo" (indicador do Dashboard)
export async function getNewOrdersCount() {
  const data = await request('/pedidos?status=novo&limite=1')
  return data.total
}

// ---------- Cupons ----------
export function listCoupons() {
  return request('/cupons')
}

// Devolve null quando o cupom não existe
export async function getCoupon(id) {
  try {
    return await request(`/cupons/${encodeURIComponent(id)}`)
  } catch (error) {
    if (error.status === 404) return null
    throw error
  }
}

export function createCoupon(data) {
  return request('/cupons', { method: 'POST', body: data })
}

export function updateCoupon(id, data) {
  return request(`/cupons/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: data,
  })
}

export function deleteCoupon(id) {
  return request(`/cupons/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

// Todos os produtos, sem as imagens (para as listas de escolha do painel).
// tipo: 'simples' deixa os combos de fora.
export async function listAllProducts(tipo = '') {
  const products = []
  let page = 1
  let totalPages = 1
  while (page <= totalPages) {
    const result = await request(
      `/produtos${buildQuery({ resumo: 1, limite: 50, pagina: page, tipo })}`,
    )
    products.push(...result.data)
    totalPages = result.totalPages
    page += 1
  }
  return products
}

// ---------- Dados da loja ----------
export function updateStore(data) {
  return request('/loja', { method: 'PUT', body: data })
}