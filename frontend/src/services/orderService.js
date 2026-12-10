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

export function listMyOrders() {
  return request('/pedidos/meus')
}


export const saveLastOrder = (order) => writeStorage(LAST_ORDER_KEY, order)
export const getLastOrder = () => readStorage(LAST_ORDER_KEY)

export const saveCustomer = (customer) => writeStorage(CUSTOMER_KEY, customer)
export const getSavedCustomer = () => readStorage(CUSTOMER_KEY)