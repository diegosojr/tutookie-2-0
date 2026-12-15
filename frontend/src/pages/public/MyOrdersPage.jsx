import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { listMyOrders } from '../../services/orderService.js'
import { formatPrice } from '../../utils/format.js'
import { formatSchedule } from '../../utils/schedule.js'
import {
  deliveryNoun,
  formatDateTime,
  statusLabel,
  statusTagClass,
} from '../../utils/orders.js'
import StatusMessage from '../../components/StatusMessage.jsx'
import Pagination from '../../components/Pagination.jsx'

// Histórico de pedidos do cliente logado.
function MyOrdersPage() {
  const [page, setPage] = useState(1)
  const fetchOrders = useCallback(() => listMyOrders({ pagina: page }), [page])
  const orders = useAsyncData(fetchOrders)

  let content

  if (orders.status === 'loading') {
    content = <StatusMessage type="loading" title="Carregando seus pedidos..." />
  } else if (orders.status === 'error') {
    content = (
      <StatusMessage
        type="error"
        title="Não foi possível carregar seus pedidos"
        message={orders.error.message}
        onRetry={orders.reload}
      />
    )
  } else if (orders.data.total === 0) {
    content = (
      <StatusMessage
        type="empty"
        title="Você ainda não fez pedidos"
        message="Os pedidos feitos com a sua conta aparecem aqui."
      >
        <Link to="/produtos" className="btn">
          Ver produtos
        </Link>
      </StatusMessage>
    )
  } else {
    content = (
      <>
        <ul className="order-list">
          {orders.data.data.map((order) => (
            <li key={order.id} className="order-card">
              <div className="order-card__top">
                <h2>
                  <Link to={`/meus-pedidos/${order.id}`}>
                    Pedido nº {order.numero}
                  </Link>
                </h2>
                <span className={`status-tag ${statusTagClass(order.status)}`}>
                  {statusLabel(order.status, order.tipoEntrega)}
                </span>
              </div>
              <p>
                {order.itens
                  .map((item) => `${item.quantidade}x ${item.nome}`)
                  .join(', ')}
              </p>
              <p className="summary__note">
                Feito em {formatDateTime(order.criadoEm)}
                {order.agendamento &&
                  ` · ${deliveryNoun(order)}: ${formatSchedule(order.agendamento)}`}
              </p>
              <p className="order-card__total">{formatPrice(order.total)}</p>
            </li>
          ))}
        </ul>
        <Pagination
          page={orders.data.page}
          totalPages={orders.data.totalPages}
          onChange={setPage}
        />
      </>
    )
  }

  return (
    <>
      <header className="page-header">
        <h1>Meus pedidos</h1>
        <p>Acompanhe o andamento e veja o histórico das suas compras.</p>
      </header>
      {content}
    </>
  )
}

export default MyOrdersPage
