import { useCallback } from 'react'
import { Link, useParams } from 'react-router'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { getMyOrder, getStore } from '../../services/orderService.js'
import { formatPrice } from '../../utils/format.js'
import { formatSchedule } from '../../utils/schedule.js'
import { buildWhatsAppLink, paymentLabel } from '../../utils/whatsapp.js'
import { statusLabel, statusTagClass, formatDateTime } from '../../utils/orders.js'
import StatusMessage from '../../components/StatusMessage.jsx'
import OrderTotals from '../../components/OrderTotals.jsx'

function MyOrderDetailPage() {
  const { id } = useParams()
  const fetchOrder = useCallback(() => getMyOrder(id), [id])
  const order = useAsyncData(fetchOrder)
  const store = useAsyncData(getStore)

  if (order.status === 'loading') {
    return <StatusMessage type="loading" title="Carregando pedido..." />
  }

  if (order.status === 'error') {
    return (
      <StatusMessage
        type="error"
        title="Não foi possível carregar o pedido"
        message={order.error.message}
        onRetry={order.reload}
      />
    )
  }

  if (order.data === null) {
    return (
      <StatusMessage
        type="empty"
        title="Pedido não encontrado"
        message="Esse pedido não existe ou não é da sua conta."
      >
        <Link to="/meus-pedidos" className="btn">
          Ver meus pedidos
        </Link>
      </StatusMessage>
    )
  }

  const item = order.data
  const address = item.endereco

  return (
    <section className="placed" aria-labelledby="pedido-title">
      <header className="page-header">
        <h1 id="pedido-title">Pedido nº {item.numero}</h1>
        <p>
          Feito em {formatDateTime(item.criadoEm)} ·{' '}
          <span className={`status-tag ${statusTagClass(item.status)}`}>
            {statusLabel(item.status)}
          </span>
        </p>
      </header>

      <div className="summary">
        <h2>Itens</h2>
        <ul className="summary__lines">
          {item.itens.map((line) => (
            <li key={line.produtoId} className="summary__row">
              <span>
                {line.quantidade}x {line.nome}
              </span>
              <span>{formatPrice(line.subtotal)}</span>
            </li>
          ))}
        </ul>
        <OrderTotals order={item} />
      </div>

      <div className="summary">
        <h2>Entrega e pagamento</h2>
        <dl className="detail-list">
          <div>
            <dt>Quando</dt>
            <dd>
              {item.agendamento
                ? formatSchedule(item.agendamento)
                : 'O quanto antes'}
            </dd>
          </div>
          <div>
            <dt>Endereço</dt>
            <dd>
              {address.rua}, {address.numero}
              {address.complemento ? ` (${address.complemento})` : ''} —{' '}
              {address.bairro}
            </dd>
          </div>
          <div>
            <dt>Pagamento</dt>
            <dd>{paymentLabel(item.pagamento)}</dd>
          </div>
          {item.observacao && (
            <div>
              <dt>Observações</dt>
              <dd>{item.observacao}</dd>
            </div>
          )}
        </dl>
      </div>

      <div className="summary__actions">
        {store.status === 'success' && (
          <a
            className="btn"
            href={buildWhatsAppLink(
              store.data.whatsapp,
              `Olá! Quero falar sobre o meu pedido nº ${item.numero}.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
          >
            Falar sobre este pedido no WhatsApp
          </a>
        )}
        <Link to="/meus-pedidos" className="btn btn--secondary">
          Voltar aos meus pedidos
        </Link>
      </div>
    </section>
  )
}

export default MyOrderDetailPage
