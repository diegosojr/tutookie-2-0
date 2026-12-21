import { useCallback } from 'react'
import { Link, useParams } from 'react-router'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { getMyOrder, getStore } from '../../services/orderService.js'
import { formatSchedule } from '../../utils/schedule.js'
import {
  buildWhatsAppLink,
  describeChange,
  paymentLabel,
} from '../../utils/whatsapp.js'
import {
  formatAddress,
  paidLabel,
  formatDateTime,
  isPickup,
  statusLabel,
  statusTagClass,
} from '../../utils/orders.js'
import StatusMessage from '../../components/StatusMessage.jsx'
import OrderLines from '../../components/OrderLines.jsx'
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
  const pickup = isPickup(item)

  return (
    <section className="placed" aria-labelledby="pedido-title">
      <header className="page-header">
        <h1 id="pedido-title">Pedido nº {item.numero}</h1>
        <p>
          Feito em {formatDateTime(item.criadoEm)} ·{' '}
          <span className={`status-tag ${statusTagClass(item.status)}`}>
            {statusLabel(item.status, item.tipoEntrega)}
          </span>
        </p>
      </header>

      <div className="summary">
        <h2>Itens</h2>
        <OrderLines items={item.itens} />
        <OrderTotals order={item} />
      </div>

      <div className="summary">
        <h2>{pickup ? 'Retirada' : 'Entrega'} e pagamento</h2>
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
            <dt>{pickup ? 'Retirar em' : 'Endereço'}</dt>
            <dd>
              {pickup
                ? store.data?.retiradaEndereco || 'Na loja'
                : formatAddress(item.endereco)}
            </dd>
          </div>
          {!pickup && item.endereco.referencia && (
            <div>
              <dt>Ponto de referência</dt>
              <dd>{item.endereco.referencia}</dd>
            </div>
          )}
          <div>
            <dt>Pagamento</dt>
            <dd>
              {paymentLabel(item.pagamento)}
              {(item.pago || item.valorPago > 0) && ` · ${paidLabel(item)}`}
              {describeChange(item) && ` · ${describeChange(item)}`}
            </dd>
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
