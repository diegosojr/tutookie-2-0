import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { listOrders } from '../../services/adminService.js'
import { formatPrice } from '../../utils/format.js'
import {
  STATUS_OPTIONS,
  statusLabel,
  statusTagClass,
  formatDateTime,
} from '../../utils/orders.js'
import { paymentLabel } from '../../utils/whatsapp.js'
import { formatSchedule } from '../../utils/schedule.js'
import StatusMessage from '../../components/StatusMessage.jsx'
import Pagination from '../../components/Pagination.jsx'

const PAGE_SIZE = 10

function AdminOrdersPage() {
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)

  // Filtro e paginação são feitos pela API
  const fetchOrders = useCallback(
    () => listOrders({ status, pagina: page, limite: PAGE_SIZE }),
    [status, page],
  )
  const orders = useAsyncData(fetchOrders)

  function changeStatus(value) {
    setStatus(value)
    setPage(1)
  }

  let content

  if (orders.status === 'loading') {
    content = <StatusMessage type="loading" title="Carregando pedidos..." />
  } else if (orders.status === 'error') {
    content = (
      <StatusMessage
        type="error"
        title="Não foi possível carregar os pedidos"
        message={orders.error.message}
        onRetry={orders.reload}
      />
    )
  } else {
    const { data: items, page: currentPage, total, totalPages } = orders.data

    content =
      total === 0 ? (
        <StatusMessage
          type="empty"
          title={status ? 'Nenhum pedido com esse status' : 'Nenhum pedido ainda'}
          message={
            status
              ? 'Escolha outro status ou veja todos.'
              : 'Quando um cliente finalizar uma compra, o pedido aparece aqui.'
          }
          onRetry={status ? () => changeStatus('') : undefined}
          actionLabel="Ver todos"
        />
      ) : (
        <>
          <p className="catalog__count" role="status">
            {total === 1 ? '1 pedido' : `${total} pedidos`}
            {totalPages > 1 && ` — página ${currentPage} de ${totalPages}`}
          </p>

          <div
            className="table-wrap"
            role="region"
            aria-label="Tabela de pedidos"
            tabIndex={0}
          >
            <table className="admin-table">
              <caption className="visually-hidden">Pedidos recebidos</caption>
              <thead>
                <tr>
                  <th scope="col">Pedido</th>
                  <th scope="col">Data</th>
                  <th scope="col">Cliente</th>
                  <th scope="col">Bairro</th>
                  <th scope="col">Entrega</th>
                  <th scope="col">Pagamento</th>
                  <th scope="col">Total</th>
                  <th scope="col">Status</th>
                  <th scope="col">Ações</th>
                </tr>
              </thead>
              <tbody>
                {items.map((order) => (
                  <tr key={order.id}>
                    <th scope="row" className="admin-table__name">
                      nº {order.numero}
                    </th>
                    <td>{formatDateTime(order.criadoEm)}</td>
                    <td>{order.cliente.nome}</td>
                    <td>{order.endereco.bairro}</td>
                    <td>
                      {order.agendamento
                        ? formatSchedule(order.agendamento)
                        : 'O quanto antes'}
                    </td>
                    <td>{paymentLabel(order.pagamento)}</td>
                    <td>{formatPrice(order.total)}</td>
                    <td>
                      <span className={`status-tag ${statusTagClass(order.status)}`}>
                        {statusLabel(order.status)}
                      </span>
                    </td>
                    <td>
                      <Link
                        to={`/admin/pedidos/${order.id}`}
                        className="btn btn--secondary btn--small"
                        aria-label={`Ver o pedido nº ${order.numero}`}
                      >
                        Ver
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={currentPage}
            totalPages={totalPages}
            onChange={setPage}
          />
        </>
      )
  }

  return (
    <>
      <div className="page-actions">
        <h1>Pedidos</h1>
        <button type="button" className="btn btn--secondary" onClick={orders.reload}>
          Atualizar
        </button>
      </div>

      <div className="filters">
        <div className="field">
          <label htmlFor="filtro-status">Status</label>
          <select
            id="filtro-status"
            value={status}
            onChange={(event) => changeStatus(event.target.value)}
          >
            <option value="">Todos</option>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="admin-section">{content}</div>
    </>
  )
}

export default AdminOrdersPage