import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { useStore } from '../../hooks/useStore.js'
import {
  getOrderById,
  updateOrderPayment,
  updateOrderStatus,
} from '../../services/adminService.js'
import { notifyOrdersChanged, onOrdersChanged } from '../../utils/ordersEvents.js'
import { printOrder } from '../../utils/printer.js'
import { describeDetails } from '../../utils/product.js'
import { formatPrice } from '../../utils/format.js'
import {
  STATUS_OPTIONS,
  isPickup,
  formatStreet,
  hasPhone,
  paidLabel,
  statusLabel,
  statusTagClass,
  formatDateTime,
  formatPhone,
  whatsappToCustomer,
} from '../../utils/orders.js'
import { describeChange, paymentLabel } from '../../utils/whatsapp.js'
import { formatSchedule } from '../../utils/schedule.js'
import StatusMessage from '../../components/StatusMessage.jsx'
import OrderTotals from '../../components/OrderTotals.jsx'

function AdminOrderDetailPage() {
  const { id } = useParams()
  const fetchOrder = useCallback(() => getOrderById(id), [id])
  const order = useAsyncData(fetchOrder)
  const { images } = useStore()

  // O pedido pode ser respondido pelo aviso, com esta tela aberta
  const { reload } = order
  useEffect(() => onOrdersChanged(reload), [reload])

  // Status escolhido na lista (vazio = o mesmo do pedido)
  const [selected, setSelected] = useState(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)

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
        message="Esse pedido não existe."
      >
        <Link to="/admin/pedidos" className="btn">
          Voltar para os pedidos
        </Link>
      </StatusMessage>
    )
  }

  const item = order.data
  const address = item.endereco
  const pickup = isPickup(item)
  const currentStatus = selected ?? item.status

  async function run(action, successText) {
    setSaving(true)
    setMessage(null)
    try {
      await action()
      if (successText) setMessage({ type: 'success', text: successText })
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    } finally {
      setSaving(false)
    }
  }

  function handleSave() {
    return run(async () => {
      await updateOrderStatus(item.id, currentStatus, item.status)
      setSelected(null)
      notifyOrdersChanged()
    }, 'Status atualizado.')
  }

  function handlePayment() {
    return run(
      async () => {
        await updateOrderPayment(item.id, !item.pago)
        notifyOrdersChanged()
      },
      item.pago ? 'Pedido marcado como a pagar.' : 'Pedido marcado como pago.',
    )
  }

  const contactLink = whatsappToCustomer(
    item.cliente.telefone,
    `Olá, ${item.cliente.nome}! Aqui é da Tutookie, sobre o seu pedido nº ${item.numero}.`,
  )

  return (
    <>
      <div className="page-actions">
        <h1>Pedido nº {item.numero}</h1>
        <div className="form-actions">
          {item.status !== 'cancelado' && (
            <Link to={`/admin/pedidos/${item.id}/editar`} className="btn">
              Editar pedido
            </Link>
          )}
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => run(() => printOrder(item, images.logo))}
            disabled={saving}
          >
            Imprimir
          </button>
          <Link to="/admin/pedidos" className="btn btn--secondary">
            Voltar aos pedidos
          </Link>
        </div>
      </div>

      <p>
        Feito em {formatDateTime(item.criadoEm)} ·{' '}
        <span className={`status-tag ${statusTagClass(item.status)}`}>
          {statusLabel(item.status, item.tipoEntrega)}
        </span>
      </p>

      <section className="detail-card" aria-labelledby="status-title">
        <h2 id="status-title">Status do pedido</h2>
        <div className="status-form">
          <div className="field">
            <label htmlFor="novo-status">Alterar para</label>
            <select
              id="novo-status"
              value={currentStatus}
              onChange={(event) => setSelected(event.target.value)}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {statusLabel(option.value, item.tipoEntrega)}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="btn"
            onClick={handleSave}
            disabled={saving || currentStatus === item.status}
          >
            {saving ? 'Salvando...' : 'Salvar status'}
          </button>
        </div>
        {message && (
          <p
            className={`form-alert${message.type === 'success' ? ' form-alert--success' : ''}`}
            role={message.type === 'success' ? 'status' : 'alert'}
          >
            {message.text}
          </p>
        )}
      </section>

      <div className="details-grid">
        <section className="detail-card" aria-labelledby="cliente-title">
          <h2 id="cliente-title">Cliente</h2>
          <dl className="detail-list">
            <div>
              <dt>Nome</dt>
              <dd>{item.cliente.nome}</dd>
            </div>
            <div>
              <dt>Telefone</dt>
              <dd>{formatPhone(item.cliente.telefone) || 'Não informado'}</dd>
            </div>
            <div>
              <dt>Pedidos na loja</dt>
              <dd>{item.pedidosDoCliente}</dd>
            </div>
          </dl>
          {hasPhone(item) && (
            <a
              className="btn btn--secondary btn--small"
              href={contactLink}
              target="_blank"
              rel="noopener noreferrer"
            >
              Chamar no WhatsApp
            </a>
          )}
        </section>

        <section className="detail-card" aria-labelledby="entrega-title">
          <h2 id="entrega-title">{pickup ? 'Retirada no local' : 'Entrega'}</h2>
          <dl className="detail-list">
            {!pickup && (
              <>
                <div>
                  <dt>Endereço</dt>
                  <dd>
                    {formatStreet(address) || 'Não informado'}
                  </dd>
                </div>
                <div>
                  <dt>Bairro</dt>
                  <dd>{address.bairro || 'Não informado'}</dd>
                </div>
                <div>
                  <dt>Ponto de referência</dt>
                  <dd>{address.referencia || 'Não informado'}</dd>
                </div>
              </>
            )}
            <div>
              <dt>Quando</dt>
              <dd>
                {item.agendamento
                  ? `Agendado: ${formatSchedule(item.agendamento)}`
                  : 'O quanto antes'}
              </dd>
            </div>
            <div>
              <dt>Pagamento</dt>
              <dd>
                {paymentLabel(item.pagamento)} ·{' '}
                {paidLabel(item)}
                {item.valorPago > 0 && ` (já pagou ${formatPrice(item.valorPago)})`}
                {describeChange(item) && (
                  <>
                    <br />
                    {describeChange(item)}
                  </>
                )}
              </dd>
            </div>
            {item.observacao && (
              <div>
                <dt>Observação</dt>
                <dd>{item.observacao}</dd>
              </div>
            )}
          </dl>
          <button
            type="button"
            className="btn btn--secondary btn--small"
            onClick={handlePayment}
            disabled={saving}
          >
            {item.pago
              ? 'Marcar como a pagar'
              : item.valorPago > 0
                ? 'Recebi o que faltava'
                : 'Marcar como pago'}
          </button>
        </section>
      </div>

      <section className="detail-card" aria-labelledby="itens-title">
        <h2 id="itens-title">Itens</h2>
        <div className="table-wrap">
          <table className="admin-table">
            <caption className="visually-hidden">Itens do pedido</caption>
            <thead>
              <tr>
                <th scope="col">Produto</th>
                <th scope="col">Qtd.</th>
                <th scope="col">Preço</th>
                <th scope="col">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {item.itens.map((line, index) => (
                <tr key={`${line.produtoId}-${index}`}>
                  <th scope="row" className="admin-table__name">
                    {line.nome}
                    {describeDetails(line) && (
                      <span className="item-choices">
                        {describeDetails(line)}
                      </span>
                    )}
                  </th>
                  <td>{line.quantidade}</td>
                  <td>{formatPrice(line.precoUnitario)}</td>
                  <td>{formatPrice(line.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <OrderTotals order={item} />
      </section>
    </>
  )
}

export default AdminOrderDetailPage