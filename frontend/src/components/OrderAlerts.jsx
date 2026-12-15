import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useDeviceSettings } from '../hooks/useDeviceSettings.js'
import { useStore } from '../hooks/useStore.js'
import {
  getOrderAlerts,
  takeFromPrintQueue,
  updateOrderStatus,
} from '../services/adminService.js'
import { ringBell } from '../utils/bell.js'
import { formatPrice } from '../utils/format.js'
import { notifyOrdersChanged, onOrdersChanged } from '../utils/ordersEvents.js'
import {
  isPickup,
  formatDateTime,
  whatsappToCustomer,
} from '../utils/orders.js'
import { printOrder } from '../utils/printer.js'
import { describeChoices } from '../utils/product.js'
import { formatSchedule } from '../utils/schedule.js'
import { describeChange, paymentLabel } from '../utils/whatsapp.js'
import ConfirmDialog from './ConfirmDialog.jsx'

const CHECK_MS = 7000
const RING_MS = 3500
const MAX_FAILURES = 3
const MESSAGE_MS = 6000

function NewOrderCard({ order, busy, onAccept, onRefuse }) {
  return (
    <li className="alert-order">
      <p className="alert-order__title">
        <strong>Pedido nº {order.numero}</strong>
        <strong>{formatPrice(order.total)}</strong>
      </p>
      <p>
        {order.cliente.nome} · {formatDateTime(order.criadoEm)}
      </p>
      <p>
        {isPickup(order)
          ? 'Retirada no local'
          : `Entrega: ${order.endereco.bairro}`}
        {order.agendamento && (
          <strong> · Agendado: {formatSchedule(order.agendamento)}</strong>
        )}
      </p>
      <ul>
        {order.itens.map((item, index) => (
          <li key={`${item.produtoId}-${index}`}>
            {item.quantidade}x {item.nome}
            {item.escolhas.length > 0 && ` (${describeChoices(item.escolhas)})`}
          </li>
        ))}
      </ul>
      {order.observacao && <p>Obs.: {order.observacao}</p>}
      <p>
        {paymentLabel(order.pagamento)}
        {describeChange(order) && ` · ${describeChange(order)}`}
      </p>
      {order.pagamento === 'pix' && (
        <p className="alert-order__warning">
          Confira o comprovante antes: ao aceitar, o pedido fica como pago.
        </p>
      )}
      <div className="alert-order__actions">
        <button type="button" className="btn" onClick={onAccept} disabled={busy}>
          Aceitar
        </button>
        <button
          type="button"
          className="btn btn--secondary"
          onClick={onRefuse}
          disabled={busy}
        >
          Recusar
        </button>
        <Link to={`/admin/pedidos/${order.id}`}>Ver detalhes</Link>
      </div>
    </li>
  )
}

// Fica ligado em todas as telas enquanto o administrador está logado: toca até
// o pedido ser respondido e imprime os aceitos, se este aparelho for o da
// impressora.
function OrderAlerts() {
  const { images, imagesReady } = useStore()
  const { som, imprimir } = useDeviceSettings()
  const [alerts, setAlerts] = useState({ total: 0, novos: [] })
  const [offline, setOffline] = useState(false)
  const [soundBlocked, setSoundBlocked] = useState(false)
  const [minimized, setMinimized] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [toRefuse, setToRefuse] = useState(null)
  const [message, setMessage] = useState(null)

  const logo = images.logo
  const canPrint = imprimir && imagesReady

  useEffect(() => {
    let stopped = false
    let checking = false
    let failures = 0
    let lastNumber = null

    async function printQueue(ids) {
      for (const id of ids) {
        if (stopped) return
        const order = await takeFromPrintQueue(id)
        if (!order) continue
        try {
          await printOrder(order, logo)
        } catch {
          setMessage({
            type: 'error',
            text: `Não foi possível imprimir o pedido nº ${order.numero}.`,
            orderId: order.id,
          })
        }
      }
    }

    async function check() {
      if (checking) return
      checking = true
      try {
        const data = await getOrderAlerts()
        if (stopped) return
        failures = 0
        setOffline(false)
        setAlerts(data)

        // Entrou pedido novo: atualiza a lista que estiver aberta
        const newest = Math.max(0, ...data.novos.map((order) => order.numero))
        if (lastNumber !== null && newest > lastNumber) {
          setMinimized(false)
          notifyOrdersChanged()
        }
        lastNumber = Math.max(lastNumber ?? 0, newest)

        if (canPrint) await printQueue(data.impressao)
      } catch {
        failures += 1
        if (!stopped && failures >= MAX_FAILURES) setOffline(true)
      } finally {
        checking = false
      }
    }

    check()
    const timer = setInterval(check, CHECK_MS)
    const stopListening = onOrdersChanged(check)
    return () => {
      stopped = true
      clearInterval(timer)
      stopListening()
    }
  }, [canPrint, logo])

  // A campainha repete até não sobrar pedido sem resposta
  const ringing = som && alerts.total > 0
  useEffect(() => {
    if (!ringing) return undefined
    const ring = () => ringBell().then((played) => setSoundBlocked(!played))
    ring()
    const timer = setInterval(ring, RING_MS)
    return () => clearInterval(timer)
  }, [ringing])

  async function answer(order, status) {
    setBusyId(order.id)
    setMessage(null)
    try {
      await updateOrderStatus(order.id, status, 'novo')
      const result =
        status === 'cancelado'
          ? {
              type: 'success',
              text: `Pedido nº ${order.numero} recusado.`,
              link: whatsappToCustomer(
                order.cliente.telefone,
                `Olá, ${order.cliente.nome}! Aqui é da Tutookie. Infelizmente não conseguimos aceitar o seu pedido nº ${order.numero}.`,
              ),
            }
          : { type: 'success', text: `Pedido nº ${order.numero} aceito.` }
      setMessage(result)
      // O aviso de aceito some sozinho; o de recusado fica, por causa do link
      if (!result.link) {
        setTimeout(
          () => setMessage((current) => (current === result ? null : current)),
          MESSAGE_MS,
        )
      }
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    } finally {
      setBusyId(null)
      setToRefuse(null)
      // Tira da lista na hora; a próxima consulta confirma com a API
      setAlerts((current) => {
        const novos = current.novos.filter((item) => item.id !== order.id)
        return {
          novos,
          total: current.total - (current.novos.length - novos.length),
        }
      })
      notifyOrdersChanged()
    }
  }

  const { total, novos } = alerts
  if (total === 0 && !offline && !message) return null

  return (
    <section className="order-alerts" aria-label="Avisos de pedidos">
      {offline && (
        <p className="form-alert" role="alert">
          Sem conexão com o servidor: pedidos novos podem não aparecer.
        </p>
      )}

      {message && (
        <p
          className={`form-alert${message.type === 'success' ? ' form-alert--success' : ''}`}
          role={message.type === 'success' ? 'status' : 'alert'}
        >
          {message.text}{' '}
          {message.link && (
            <a href={message.link} target="_blank" rel="noopener noreferrer">
              Avisar no WhatsApp
            </a>
          )}
          {message.orderId && (
            <Link to={`/admin/pedidos/${message.orderId}`}>Abrir o pedido</Link>
          )}{' '}
          <button
            type="button"
            className="link-button"
            onClick={() => setMessage(null)}
          >
            Fechar
          </button>
        </p>
      )}

      {total > 0 && (
        <>
          <div className="order-alerts__top">
            <h2 role="status">
              {total === 1 ? '1 pedido novo' : `${total} pedidos novos`}
            </h2>
            <button
              type="button"
              className="link-button"
              aria-expanded={!minimized}
              onClick={() => setMinimized((current) => !current)}
            >
              {minimized ? 'Mostrar' : 'Minimizar'}
            </button>
          </div>

          {som && soundBlocked && (
            <button
              type="button"
              className="btn btn--secondary btn--small"
              onClick={() =>
                ringBell().then((played) => setSoundBlocked(!played))
              }
            >
              Ativar o som neste aparelho
            </button>
          )}

          {!minimized && (
            <ul className="order-alerts__list">
              {novos.map((order) => (
                <NewOrderCard
                  key={order.id}
                  order={order}
                  busy={busyId !== null}
                  onAccept={() => answer(order, 'confirmado')}
                  onRefuse={() => setToRefuse(order)}
                />
              ))}
            </ul>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(toRefuse)}
        title="Recusar pedido?"
        message={
          toRefuse
            ? `O pedido nº ${toRefuse.numero}, de ${toRefuse.cliente.nome}, será cancelado. Depois você pode avisar o cliente pelo WhatsApp.`
            : ''
        }
        confirmLabel="Sim, recusar"
        busyLabel="Recusando..."
        busy={busyId !== null}
        onConfirm={() => answer(toRefuse, 'cancelado')}
        onCancel={() => setToRefuse(null)}
      />
    </section>
  )
}

export default OrderAlerts
