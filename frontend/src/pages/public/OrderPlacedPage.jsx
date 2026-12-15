import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useAuth } from '../../hooks/useAuth.js'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { getStore, getLastOrder } from '../../services/orderService.js'
import { deliveryNoun, formatAddress, isPickup } from '../../utils/orders.js'
import { describeChange, paymentLabel } from '../../utils/whatsapp.js'
import { formatSchedule } from '../../utils/schedule.js'
import StatusMessage from '../../components/StatusMessage.jsx'
import OrderLines from '../../components/OrderLines.jsx'
import OrderTotals from '../../components/OrderTotals.jsx'
import PaymentDialog from '../../components/PaymentDialog.jsx'

function OrderPlacedPage() {
  const location = useLocation()
  const { user } = useAuth()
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

  const pickup = isPickup(order)

  return (
    <section className="placed" aria-labelledby="placed-title">
      <header className="page-header">
        <h1 id="placed-title">Pedido nº {order.numero} recebido!</h1>
        <p>
          Falta só um passo: envie o pedido pelo WhatsApp para confirmarmos o
          pagamento e {pickup ? 'a retirada' : 'a entrega'}.
        </p>
      </header>

      <div className="summary">
        <h2>Resumo</h2>
        <OrderLines items={order.itens} />
        <OrderTotals order={order} />
        <p className="summary__note">
          Pagamento: {paymentLabel(order.pagamento)}
          {describeChange(order) && ` · ${describeChange(order)}`}
          {order.agendamento && (
            <>
              <br />
              {deliveryNoun(order)} agendada para:{' '}
              {formatSchedule(order.agendamento)}
            </>
          )}
          <br />
          {pickup ? (
            <>
              Retirar em: {store.data?.retiradaEndereco}
              {store.data?.retiradaReferencia &&
                ` (${store.data.retiradaReferencia})`}
            </>
          ) : (
            <>Entrega em: {formatAddress(order.endereco)}</>
          )}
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
            {user && (
              <Link to="/meus-pedidos" className="btn btn--secondary">
                Acompanhar meus pedidos
              </Link>
            )}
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