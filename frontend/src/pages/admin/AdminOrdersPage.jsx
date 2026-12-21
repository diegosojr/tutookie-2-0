import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { listOrders, downloadOrders } from '../../services/adminService.js'
import { listCategories } from '../../services/productService.js'
import { formatPrice } from '../../utils/format.js'
import { onOrdersChanged } from '../../utils/ordersEvents.js'
import {
  STATUS_OPTIONS,
  isPickup,
  paidLabel,
  statusLabel,
  statusTagClass,
  formatDateTime,
} from '../../utils/orders.js'
import { paymentLabel } from '../../utils/whatsapp.js'
import { formatSchedule, toLocalDateString } from '../../utils/schedule.js'
import StatusMessage from '../../components/StatusMessage.jsx'
import Pagination from '../../components/Pagination.jsx'

const PAGE_SIZE = 20
const DAY = 24 * 60 * 60 * 1000
const PAYMENTS = ['pix', 'cartao', 'dinheiro']

const EMPTY_FILTERS = {
  q: '',
  status: '',
  pagamento: '',
  tipoEntrega: '',
  bairro: '',
  categoria: '',
  periodo: 'pedido',
  de: '',
  ate: '',
}

// Atalhos de período (calculados na hora do clique)
const PRESETS = [
  {
    label: 'Entregas agendadas para hoje',
    build: (today) => ({ periodo: 'entrega', de: today, ate: today }),
  },
  {
    label: 'Próximas entregas agendadas',
    build: (today) => ({ periodo: 'entrega', de: today, ate: '' }),
  },
  {
    label: 'Pedidos de hoje',
    build: (today) => ({ periodo: 'pedido', de: today, ate: today }),
  },
  {
    label: 'Últimos 7 dias',
    build: (today) => ({
      periodo: 'pedido',
      de: toLocalDateString(Date.now() - 6 * DAY),
      ate: today,
    }),
  },
  {
    label: 'Este mês',
    build: (today) => ({
      periodo: 'pedido',
      de: `${today.slice(0, 8)}01`,
      ate: today,
    }),
  },
]

function OrdersSummary({ summary, categoryName }) {
  // Com o filtro de categoria, separa o que é dela do total dos pedidos
  const items = [
    ...(summary.categoria
      ? [
          {
            label: `Vendido em ${categoryName}`,
            value: formatPrice(summary.categoria.totalVendido),
          },
          {
            label: `Itens de ${categoryName}`,
            value: summary.categoria.itens,
          },
        ]
      : []),
    {
      label: summary.categoria ? 'Total dos pedidos' : 'Total vendido',
      value: formatPrice(summary.totalVendido),
    },
    { label: 'Pedidos válidos', value: summary.pedidos },
    { label: 'Valor médio por pedido', value: formatPrice(summary.ticketMedio) },
    { label: 'Taxas de entrega', value: formatPrice(summary.entregas) },
    { label: 'Descontos', value: formatPrice(summary.descontos) },
    { label: 'Cancelados', value: summary.cancelados },
  ]

  return (
    <>
      <ul className="stats stats--compact" aria-label="Resumo dos pedidos filtrados">
        {items.map((item) => (
          <li key={item.label} className="stat">
            <span className="stat__value">{item.value}</span>
            <span className="stat__label">{item.label}</span>
          </li>
        ))}
      </ul>
      <p className="field__hint">
        Os valores somam todos os pedidos encontrados pelos filtros, menos os
        cancelados.
        {summary.categoria &&
          ` O valor de ${categoryName} conta só os produtos dessa categoria, sem a taxa de entrega e antes dos descontos.`}
      </p>
    </>
  )
}

function AdminOrdersPage() {
  // "draft" é o que está no formulário; "filters" é o que foi aplicado
  const [draft, setDraft] = useState(EMPTY_FILTERS)
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [page, setPage] = useState(1)
  const [downloading, setDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState('')

  // Filtro, totais e paginação são feitos pela API
  const fetchOrders = useCallback(
    () => listOrders({ ...filters, pagina: page, limite: PAGE_SIZE }),
    [filters, page],
  )
  const orders = useAsyncData(fetchOrders)
  const categories = useAsyncData(listCategories).data ?? []

  // Entrou pedido novo ou alguém respondeu um: atualiza a lista
  const { reload } = orders
  useEffect(() => onOrdersChanged(reload), [reload])

  function apply(next) {
    setDraft(next)
    setFilters(next)
    setPage(1)
    setDownloadError('')
  }

  function handleChange(event) {
    const { name, value } = event.target
    setDraft((current) => ({ ...current, [name]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    apply(draft)
  }

  async function handleDownload() {
    setDownloading(true)
    setDownloadError('')
    try {
      await downloadOrders(filters)
    } catch (error) {
      setDownloadError(error.message)
    } finally {
      setDownloading(false)
    }
  }

  const hasFilters = JSON.stringify(filters) !== JSON.stringify(EMPTY_FILTERS)
  // Bairros que já tiveram pedidos (o escolhido fica sempre na lista)
  const neighborhoods = [
    ...new Set([...(orders.data?.bairros ?? []), draft.bairro].filter(Boolean)),
  ]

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
          title={hasFilters ? 'Nenhum pedido encontrado' : 'Nenhum pedido ainda'}
          message={
            hasFilters
              ? 'Mude os filtros ou veja todos os pedidos.'
              : 'Quando um cliente finalizar uma compra, o pedido aparece aqui.'
          }
          onRetry={hasFilters ? () => apply(EMPTY_FILTERS) : undefined}
          actionLabel="Ver todos"
        />
      ) : (
        <>
          <OrdersSummary
            summary={orders.data.resumo}
            categoryName={
              categories.find((category) => category.id === filters.categoria)?.nome ??
              'categoria'
            }
          />

          <div className="page-actions orders-count">
            <p className="catalog__count" role="status">
              {total === 1 ? '1 pedido' : `${total} pedidos`}
              {totalPages > 1 && ` — página ${currentPage} de ${totalPages}`}
            </p>
            <button
              type="button"
              className="btn btn--secondary btn--small"
              onClick={handleDownload}
              disabled={downloading}
            >
              {downloading ? 'Gerando...' : 'Baixar planilha (CSV)'}
            </button>
          </div>

          {downloadError && (
            <p className="form-alert" role="alert">
              {downloadError}
            </p>
          )}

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
                    <td>
                      {isPickup(order)
                        ? 'Retirada'
                        : order.endereco.bairro || 'Não informado'}
                    </td>
                    <td>
                      {order.agendamento
                        ? formatSchedule(order.agendamento)
                        : 'O quanto antes'}
                    </td>
                    <td>
                      {paymentLabel(order.pagamento)}
                      {(order.pago || order.valorPago > 0) && (
                        <span className="admin-table__note">{paidLabel(order)}</span>
                      )}
                    </td>
                    <td>
                      {formatPrice(order.total)}
                      {order.cupom && (
                        <span className="admin-table__note">
                          Cupom {order.cupom.codigo}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`status-tag ${statusTagClass(order.status)}`}>
                        {statusLabel(order.status, order.tipoEntrega)}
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
        <div className="form-actions">
          <Link to="/admin/pedidos/novo" className="btn">
            Novo pedido
          </Link>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={orders.reload}
          >
            Atualizar
          </button>
        </div>
      </div>

      <div className="preset-list" role="group" aria-label="Filtros rápidos">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            className="btn btn--secondary btn--small"
            onClick={() =>
              apply({
                ...EMPTY_FILTERS,
                ...preset.build(toLocalDateString(Date.now())),
              })
            }
          >
            {preset.label}
          </button>
        ))}
      </div>

      <form className="order-filters" onSubmit={handleSubmit}>
        <div className="field order-filters__wide">
          <label htmlFor="filtro-q">Buscar</label>
          <input
            id="filtro-q"
            name="q"
            type="search"
            placeholder="Nome, telefone ou número do pedido"
            value={draft.q}
            onChange={handleChange}
          />
        </div>

        <div className="field">
          <label htmlFor="filtro-periodo">Filtrar datas por</label>
          <select
            id="filtro-periodo"
            name="periodo"
            value={draft.periodo}
            onChange={handleChange}
          >
            <option value="pedido">Data do pedido</option>
            <option value="entrega">Data agendada da entrega</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="filtro-de">De</label>
          <input
            id="filtro-de"
            name="de"
            type="date"
            max={draft.ate || undefined}
            value={draft.de}
            onChange={handleChange}
          />
        </div>

        <div className="field">
          <label htmlFor="filtro-ate">Até</label>
          <input
            id="filtro-ate"
            name="ate"
            type="date"
            min={draft.de || undefined}
            value={draft.ate}
            onChange={handleChange}
          />
        </div>

        <div className="field">
          <label htmlFor="filtro-categoria">Categoria do produto</label>
          <select
            id="filtro-categoria"
            name="categoria"
            value={draft.categoria}
            onChange={handleChange}
          >
            <option value="">Todas</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="filtro-status">Status</label>
          <select
            id="filtro-status"
            name="status"
            value={draft.status}
            onChange={handleChange}
          >
            <option value="">Todos</option>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="filtro-pagamento">Pagamento</label>
          <select
            id="filtro-pagamento"
            name="pagamento"
            value={draft.pagamento}
            onChange={handleChange}
          >
            <option value="">Todos</option>
            {PAYMENTS.map((payment) => (
              <option key={payment} value={payment}>
                {paymentLabel(payment)}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="filtro-tipoEntrega">Entrega ou retirada</label>
          <select
            id="filtro-tipoEntrega"
            name="tipoEntrega"
            value={draft.tipoEntrega}
            onChange={handleChange}
          >
            <option value="">Todos</option>
            <option value="entrega">Entrega</option>
            <option value="retirada">Retirada no local</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="filtro-bairro">Bairro</label>
          <select
            id="filtro-bairro"
            name="bairro"
            value={draft.bairro}
            onChange={handleChange}
          >
            <option value="">Todos</option>
            {neighborhoods.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="order-filters__actions">
          <button type="submit" className="btn">
            Filtrar
          </button>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => apply(EMPTY_FILTERS)}
          >
            Limpar filtros
          </button>
        </div>
      </form>

      <div className="admin-section">{content}</div>
    </>
  )
}

export default AdminOrdersPage
