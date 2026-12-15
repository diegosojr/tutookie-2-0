import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { getOrderById, updateOrderStatus } from '../../services/adminService.js'
import { formatPrice } from '../../utils/format.js'
import {
  STATUS_OPTIONS,
  statusLabel,
  statusTagClass,
  formatDateTime,
  formatPhone,
  whatsappToCustomer,
} from '../../utils/orders.js'
import { paymentLabel } from '../../utils/whatsapp.js'
import { formatSchedule } from '../../utils/schedule.js'
import StatusMessage from '../../components/StatusMessage.jsx'

function AdminOrderDetailPage() {
  const { id } = useParams()
  const fetchOrder = useCallback(() => getOrderById(id), [id])
  const order = useAsyncData(fetchOrder)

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
  const currentStatus = selected ?? item.status

  async function handleSave() {
    setSaving(true)
    setMessage(null)
    try {
      await updateOrderStatus(item.id, currentStatus)
      setMessage({ type: 'success', text: 'Status atualizado.' })
      setSelected(null)
      order.reload()
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    } finally {
      setSaving(false)
    }
  }

  const contactLink = whatsappToCustomer(
    item.cliente.telefone,
    `Olá, ${item.cliente.nome}! Aqui é da Tutookie, sobre o seu pedido nº ${item.numero}.`,
  )

  return (
    <>
      <div className="page-actions">
        <h1>Pedido nº {item.numero}</h1>
        <Link to="/admin/pedidos" className="btn btn--secondary">
          Voltar aos pedidos
        </Link>
      </div>

      <p>
        Feito em {formatDateTime(item.criadoEm)} ·{' '}
        <span className={`status-tag ${statusTagClass(item.status)}`}>
          {statusLabel(item.status)}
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
                  {option.label}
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
              <dd>{formatPhone(item.cliente.telefone)}</dd>
            </div>
          </dl>
          <a
            className="btn btn--secondary btn--small"
            href={contactLink}
            target="_blank"
            rel="noopener noreferrer"
          >
            Chamar no WhatsApp
          </a>
        </section>

        <section className="detail-card" aria-labelledby="entrega-title">
          <h2 id="entrega-title">Entrega</h2>
          <dl className="detail-list">
            <div>
              <dt>Endereço</dt>
              <dd>
                {address.rua}, {address.numero}
                {address.complemento ? ` (${address.complemento})` : ''}
              </dd>
            </div>
            <div>
              <dt>Bairro</dt>
              <dd>{address.bairro}</dd>
            </div>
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
              <dd>{paymentLabel(item.pagamento)}</dd>
            </div>
            {item.observacao && (
              <div>
                <dt>Observação</dt>
                <dd>{item.observacao}</dd>
              </div>
            )}
          </dl>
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
              {item.itens.map((line) => (
                <tr key={line.produtoId}>
                  <th scope="row" className="admin-table__name">
                    {line.nome}
                  </th>
                  <td>{line.quantidade}</td>
                  <td>{formatPrice(line.precoUnitario)}</td>
                  <td>{formatPrice(line.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="summary__row">
          <span>Subtotal</span>
          <span>{formatPrice(item.subtotal)}</span>
        </p>
        <p className="summary__row">
          <span>Entrega ({address.bairro})</span>
          <span>{formatPrice(item.taxaEntrega)}</span>
        </p>
        <p className="summary__row summary__row--total">
          <span>Total</span>
          <span>{formatPrice(item.total)}</span>
        </p>
      </section>
    </>
  )
}

export default AdminOrderDetailPage