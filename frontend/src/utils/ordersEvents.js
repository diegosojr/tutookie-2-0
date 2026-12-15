// Avisa as telas do painel que entrou um pedido ou que um deles mudou.
const ORDERS_CHANGED = 'tutookie:pedidos-mudaram'

export const notifyOrdersChanged = () =>
  window.dispatchEvent(new Event(ORDERS_CHANGED))

export function onOrdersChanged(callback) {
  window.addEventListener(ORDERS_CHANGED, callback)
  return () => window.removeEventListener(ORDERS_CHANGED, callback)
}
