import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { getStore, getLastOrder } from '../../services/orderService.js'
import { formatPrice } from '../../utils/format.js'
import { paymentLabel } from '../../utils/whatsapp.js'
import { formatSchedule } from '../../utils/schedule.js'
import StatusMessage from '../../components/StatusMessage.jsx'
import PaymentDialog from '../../components/PaymentDialog.jsx'

function OrderPlacedPage() {
  const location = useLocation()
  const [order] = useState(() => getLastOrder())
  const store = useAsyncData(getStore)
  // Logo depois de finalizar, o pop-up de pagamento abre sozinho
  const [dialogOpen, setDialogOpen] = useState(() =>
    Boolean(location.state?.justPlaced),
  )

  if (!order) {
    return (
      <>
        <header className="page-header">
          <h1>Pedido</h1>
        </header>
        <StatusMessage
          type="empty"
          title="Nenhum pedido recente"
          message="Quando você finalizar uma compra, o resumo aparece aqui."
        >
          <Link to="/produtos" className="btn">
            Ver produtos
          </Link>
        </StatusMessage>
      </>
    )
  }

  const address = order.endereco

  return (
    <section className="placed" aria-labelledby="placed-title">
      <header className="page-header">
        <h1 id="placed-title">Pedido nº {order.numero} recebido!</h1>
        <p>
          Falta só um passo: envie o pedido pelo WhatsApp para confirmarmos o
          pagamento e a entrega.
        </p>
      </header>

      <div className="summary">
        <h2>Resumo</h2>
        <ul className="summary__lines">
          {order.itens.map((item) => (
            <li key={item.produtoId} className="summary__row">
              <span>
                {item.quantidade}x {item.nome}
              </span>
              <span>{formatPrice(item.subtotal)}</span>
            </li>
          ))}
        </ul>
        <p className="summary__row">
          <span>Subtotal</span>
          <span>{formatPrice(order.subtotal)}</span>
        </p>
        <p className="summary__row">
          <span>Entrega ({address.bairro})</span>
          <span>{formatPrice(order.taxaEntrega)}</span>
        </p>
        <p className="summary__row summary__row--total">
          <span>Total</span>
          <span>{formatPrice(order.total)}</span>
        </p>
        <p className="summary__note">
          Pagamento: {paymentLabel(order.pagamento)}
          {order.agendamento && (
            <>
              <br />
              Entrega agendada para: {formatSchedule(order.agendamento)}
            </>
          )}
          <br />
          Entrega em: {address.rua}, {address.numero}
          {address.complemento ? ` (${address.complemento})` : ''} —{' '}
          {address.bairro}
        </p>
      </div>

      {store.status === 'loading' && (
        <StatusMessage type="loading" title="Carregando..." />
      )}

      {store.status === 'error' && (
        <StatusMessage
          type="error"
          title="Não foi possível carregar os dados de pagamento"
          message={store.error.message}
          onRetry={store.reload}
        />
      )}

      {store.status === 'success' && (
        <>
          <div className="summary__actions">
            <button
              type="button"
              className="btn"
              onClick={() => setDialogOpen(true)}
            >
              {order.pagamento === 'pix'
                ? 'Pagar com Pix e enviar comprovante'
                : 'Enviar pedido pelo WhatsApp'}
            </button>
            <Link to="/produtos" className="btn btn--secondary">
              Voltar à loja
            </Link>
          </div>

          <PaymentDialog
            open={dialogOpen}
            order={order}
            store={store.data}
            onClose={() => setDialogOpen(false)}
          />
        </>
      )}
    </section>
  )
}

export default OrderPlacedPage