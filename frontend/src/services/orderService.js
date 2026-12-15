import { request } from './api.js'

const LAST_ORDER_KEY = 'tutookie:last-order'
const CUSTOMER_KEY = 'tutookie:customer'

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

function readStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

export function listNeighborhoods() {
  return request('/bairros')
}

export function getStore() {
  return request('/loja')
}

export function createOrder(data) {
  return request('/pedidos', { method: 'POST', body: data })
}

// Confere o cupom e devolve { codigo, tipo, valor, desconto, freteGratis }
export function checkCoupon(codigo, itens, tipoEntrega) {
  return request('/cupons/validar', {
    method: 'POST',
    body: { codigo, itens, tipoEntrega },
  })
}

// Pedidos do cliente logado: { data, page, limit, total, totalPages }
export function listMyOrders({ pagina = 1, limite = 10 } = {}) {
  return request(`/pedidos/meus?pagina=${pagina}&limite=${limite}`)
}

// Último pedido da conta (null se ainda não há nenhum)
export async function getMyLastOrder() {
  const result = await listMyOrders({ limite: 1 })
  return result.data[0] ?? null
}

// Devolve null quando o pedido não existe ou é de outra pessoa
export async function getMyOrder(id) {
  try {
    return await request(`/pedidos/${encodeURIComponent(id)}`)
  } catch (error) {
    if (error.status === 404 || error.status === 403) return null
    throw error
  }
}


export const saveLastOrder = (order) => writeStorage(LAST_ORDER_KEY, order)
export const getLastOrder = () => readStorage(LAST_ORDER_KEY)

export const saveCustomer = (customer) => writeStorage(CUSTOMER_KEY, customer)
export const getSavedCustomer = () => readStorage(CUSTOMER_KEY)