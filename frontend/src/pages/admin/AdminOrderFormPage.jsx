import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import {
  createManualOrder,
  editOrder,
  getOrderById,
  listAllProducts,
} from '../../services/adminService.js'
import { listNeighborhoods } from '../../services/orderService.js'
import { listCategories } from '../../services/productService.js'
import { formatPrice, parsePrice, toPriceText } from '../../utils/format.js'
import { notifyOrdersChanged } from '../../utils/ordersEvents.js'
import { amountDue, hasPhone, statusLabel } from '../../utils/orders.js'
import { toLocalDateString, toLocalTimeString } from '../../utils/schedule.js'
import OrderItemsField from '../../components/OrderItemsField.jsx'
import StatusMessage from '../../components/StatusMessage.jsx'

const START_STATUSES = ['confirmado', 'em_preparo', 'saiu_para_entrega', 'entregue']
const PAYMENTS = [
  ['pix', 'Pix'],
  ['cartao', 'Cartão'],
  ['dinheiro', 'Dinheiro'],
]

// Ordem na tela, para levar até o primeiro erro
const FIELD_ORDER = [
  'itens',
  'nome',
  'telefone',
  'tipoEntrega',
  'rua',
  'numero',
  'bairro',
  'taxaEntrega',
  'complemento',
  'referencia',
  'dataAgendamento',
  'horaAgendamento',
  'pagamento',
  'desconto',
  'situacao',
  'valorPago',
  'trocoPara',
  'status',
  'observacao',
]

const round = (value) => Math.round(value * 100) / 100

function initialValues(order) {
  const address = order?.endereco ?? {}
  return {
    nome: order?.cliente.nome ?? '',
    telefone: order && hasPhone(order) ? order.cliente.telefone : '',
    tipoEntrega: order?.tipoEntrega ?? 'retirada',
    rua: address.rua ?? '',
    numero: address.numero ?? '',
    complemento: address.complemento ?? '',
    referencia: address.referencia ?? '',
    bairro: address.bairro ?? '',
    taxaEntrega: order?.taxaEntrega ? toPriceText(order.taxaEntrega) : '',
    dataAgendamento: order?.agendamento
      ? toLocalDateString(new Date(order.agendamento).getTime())
      : '',
    horaAgendamento: order?.agendamento ? toLocalTimeString(order.agendamento) : '',
    pagamento: order?.pagamento ?? 'pix',
    desconto: order?.desconto ? toPriceText(order.desconto) : '',
    trocoPara: order?.trocoPara ? toPriceText(order.trocoPara) : '',
    observacao: order?.observacao ?? '',
    status: 'confirmado',
    // Vazio = a tela sugere, até a pessoa escolher
    situacao: '',
    valorPago: null,
    imprimir: order ? false : null,
  }
}

const initialItems = (order) =>
  (order?.itens ?? []).map((item, linha) => ({
    ...item,
    key: `linha-${linha}`,
    linha,
    preco: item.precoUnitario,
  }))

// Item antigo vai só com a posição: o servidor mantém o preço da época
const toRequest = (item) =>
  item.linha === undefined
    ? {
        produtoId: item.produtoId,
        quantidade: item.quantidade,
        escolhas: item.escolhas.map(({ produtoId, quantidade }) => ({
          produtoId,
          quantidade,
        })),
        complementos: item.complementos.map((complement) => complement.opcaoId),
      }
    : { linha: item.linha, quantidade: item.quantidade }

function OrderForm({ order, products, categories, neighborhoods }) {
  const navigate = useNavigate()
  const [values, setValues] = useState(() => initialValues(order))
  const [items, setItems] = useState(() => initialItems(order))
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const isPickup = values.tipoEntrega === 'retirada'
  const subtotal = round(
    items.reduce((sum, item) => sum + item.preco * item.quantidade, 0),
  )
  const fee = isPickup ? 0 : parsePrice(values.taxaEntrega)
  const discount = parsePrice(values.desconto)
  const total = round(subtotal - discount + fee)

  // Já pago antes da edição: se o total aumentar, falta só a diferença
  const paidBefore = order ? round(order.total - amountDue(order)) : 0
  const suggested =
    paidBefore === 0 ? 'a_pagar' : paidBefore >= total ? 'pago' : 'parcial'
  const paymentState = values.situacao || suggested
  const paidText =
    values.valorPago ??
    (paidBefore > 0 && paidBefore < total ? toPriceText(paidBefore) : '')
  const missing = round(total - parsePrice(paidText))
  const refund = round(paidBefore - total)
  const willPrint = values.imprimir ?? values.status !== 'entregue'

  // Bairros da loja e o que já estava no pedido
  const names = neighborhoods.map((item) => item.nome)
  if (values.bairro && !names.includes(values.bairro)) names.unshift(values.bairro)

  function change(changes) {
    setValues((current) => ({ ...current, ...changes }))
    setErrors((current) => {
      const next = { ...current }
      for (const name of Object.keys(changes)) delete next[name]
      return next
    })
    setSubmitError('')
  }

  const handleChange = (event) => change({ [event.target.name]: event.target.value })

  // Escolher o bairro preenche a taxa cadastrada, que ainda pode ser mudada
  function handleNeighborhood(event) {
    const found = neighborhoods.find((item) => item.nome === event.target.value)
    change({
      bairro: event.target.value,
      taxaEntrega: found ? toPriceText(found.taxa) : '',
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setErrors({})
    setSubmitError('')
    setSubmitting(true)
    const data = {
      ...values,
      itens: items.map(toRequest),
      situacao: paymentState,
      valorPago: paidText,
      imprimir: willPrint,
      edicoes: order?.edicoes,
    }
    try {
      const saved = order ? await editOrder(order.id, data) : await createManualOrder(data)
      notifyOrdersChanged()
      navigate(`/admin/pedidos/${saved.id}`)
    } catch (error) {
      const fieldErrors = error.errors ?? {}
      setErrors(fieldErrors)
      setSubmitError(error.message)
      setSubmitting(false)
      const first = FIELD_ORDER.find((name) => fieldErrors[name])
      if (first) document.getElementById(`pedido-${first}`)?.focus()
    }
  }

  const fieldProps = (name) => ({
    id: `pedido-${name}`,
    name,
    value: values[name],
    onChange: handleChange,
    'aria-invalid': errors[name] ? 'true' : undefined,
    'aria-describedby': errors[name] ? `pedido-${name}-erro` : undefined,
  })

  const renderError = (name) =>
    errors[name] && (
      <p className="field__error" id={`pedido-${name}-erro`}>
        {errors[name]}
      </p>
    )

  const renderText = (name, label, props = {}) => (
    <div className="field">
      <label htmlFor={`pedido-${name}`}>{label}</label>
      <input type="text" autoComplete="off" {...fieldProps(name)} {...props} />
      {renderError(name)}
    </div>
  )

  return (
    <form className="order-form" onSubmit={handleSubmit} noValidate>
      <section className="detail-card" aria-labelledby="produtos-title">
        <h2 id="produtos-title">Produtos</h2>
        <OrderItemsField
          items={items}
          products={products}
          categories={categories}
          error={errors.itens}
          onChange={(next) => {
            setItems(next)
            setErrors((current) => ({ ...current, itens: undefined }))
            setSubmitError('')
          }}
        />
        {order && (
          <p className="field__hint">
            Os itens que já estavam no pedido mantêm o preço da época. Os novos
            entram com o preço atual.
          </p>
        )}
      </section>

      <section className="detail-card" aria-labelledby="dados-title">
        <h2 id="dados-title">Cliente</h2>
        <div className="form-row">
          {renderText('nome', 'Nome', { maxLength: 80 })}
          {renderText('telefone', 'Telefone (opcional)', {
            type: 'tel',
            placeholder: '(83) 99999-9999',
          })}
        </div>
      </section>

      <section className="detail-card" aria-labelledby="receber-title">
        <h2 id="receber-title">Entrega ou retirada</h2>
        <div className="field">
          <label htmlFor="pedido-tipoEntrega">Como o cliente recebe</label>
          <select {...fieldProps('tipoEntrega')}>
            <option value="retirada">Retirada no local</option>
            <option value="entrega">Entrega</option>
          </select>
          {renderError('tipoEntrega')}
        </div>

        {!isPickup && (
          <>
            <div className="form-row">
              {renderText('rua', 'Rua', { maxLength: 100 })}
              {renderText('numero', 'Número', { maxLength: 10 })}
            </div>
            <div className="form-row">
              <div className="field">
                <label htmlFor="pedido-bairro">Bairro</label>
                <select {...fieldProps('bairro')} onChange={handleNeighborhood}>
                  <option value="">Escolha o bairro</option>
                  {names.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
                {renderError('bairro')}
              </div>
              {renderText('taxaEntrega', 'Taxa de entrega (R$)', {
                inputMode: 'decimal',
                placeholder: '0,00',
              })}
            </div>
            <div className="form-row">
              {renderText('complemento', 'Complemento (opcional)', { maxLength: 80 })}
              {renderText('referencia', 'Ponto de referência (opcional)', {
                maxLength: 120,
              })}
            </div>
          </>
        )}

        <div className="form-row">
          {renderText('dataAgendamento', 'Data (opcional)', { type: 'date' })}
          {renderText('horaAgendamento', 'Horário', { type: 'time' })}
        </div>
        <p className="field__hint">
          Sem data, o pedido fica como “o quanto antes”. Com data, coloque também
          um horário, mesmo que aproximado.
        </p>
      </section>

      <section className="detail-card" aria-labelledby="pagamento-title">
        <h2 id="pagamento-title">Pagamento</h2>
        <div className="form-row">
          <div className="field">
            <label htmlFor="pedido-pagamento">Forma de pagamento</label>
            <select {...fieldProps('pagamento')}>
              {PAYMENTS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            {renderError('pagamento')}
          </div>
          {renderText(
            'desconto',
            order?.cupom
              ? `Desconto do cupom ${order.cupom.codigo} (R$)`
              : 'Desconto (R$)',
            { inputMode: 'decimal', placeholder: '0,00' },
          )}
        </div>

        <div className="order-form__totals">
          <p className="summary__row">
            <span>Produtos</span>
            <span>{formatPrice(subtotal)}</span>
          </p>
          {discount > 0 && (
            <p className="summary__row summary__row--discount">
              <span>Desconto</span>
              <span>− {formatPrice(discount)}</span>
            </p>
          )}
          {!isPickup && (
            <p className="summary__row">
              <span>Entrega</span>
              <span>{formatPrice(fee)}</span>
            </p>
          )}
          <p className="summary__row summary__row--total">
            <span>Total</span>
            <span>{formatPrice(total)}</span>
          </p>
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="pedido-situacao">O cliente já pagou?</label>
            <select {...fieldProps('situacao')} value={paymentState}>
              <option value="a_pagar">Ainda não pagou</option>
              <option value="pago">Pagou tudo</option>
              <option value="parcial">Pagou uma parte</option>
            </select>
            {renderError('situacao')}
          </div>
          {paymentState === 'parcial' &&
            renderText('valorPago', 'Quanto já pagou (R$)', {
              inputMode: 'decimal',
              value: paidText,
            })}
          {values.pagamento === 'dinheiro' &&
            renderText('trocoPara', 'Troco para (opcional)', { inputMode: 'decimal' })}
        </div>
        {paymentState === 'parcial' && parsePrice(paidText) > 0 && missing > 0 && (
          <p className="amount-due" role="status">
            Falta receber {formatPrice(missing)}
          </p>
        )}
        {refund > 0 && items.length > 0 && (
          <p className="amount-due" role="status">
            O cliente já tinha pago {formatPrice(paidBefore)}. Sobram{' '}
            {formatPrice(refund)} para devolver.
          </p>
        )}
      </section>

      <section className="detail-card" aria-labelledby="final-title">
        <h2 id="final-title">Para terminar</h2>
        {!order && (
          <div className="field">
            <label htmlFor="pedido-status">Status do pedido</label>
            <select {...fieldProps('status')}>
              {START_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {statusLabel(status, values.tipoEntrega)}
                </option>
              ))}
            </select>
            {renderError('status')}
          </div>
        )}
        <div className="field">
          <label htmlFor="pedido-observacao">Observação (opcional)</label>
          <textarea {...fieldProps('observacao')} maxLength={200} rows={3} />
          {renderError('observacao')}
        </div>
        <div className="field field--check">
          <input
            id="pedido-imprimir"
            type="checkbox"
            checked={willPrint}
            onChange={(event) => change({ imprimir: event.target.checked })}
          />
          <label htmlFor="pedido-imprimir">
            {order ? 'Imprimir o cupom atualizado' : 'Imprimir o cupom'}
          </label>
        </div>
        {willPrint && (
          <p className="field__hint">
            Sai no computador marcado na tela Impressora, com o painel aberto nele.
          </p>
        )}

        {submitError && (
          <p className="form-alert" role="alert">
            {submitError}
          </p>
        )}
        <div className="form-actions">
          <button type="submit" className="btn" disabled={submitting}>
            {submitting ? 'Salvando...' : order ? 'Salvar alterações' : 'Cadastrar pedido'}
          </button>
          <Link
            to={order ? `/admin/pedidos/${order.id}` : '/admin/pedidos'}
            className="btn btn--secondary"
          >
            Cancelar
          </Link>
        </div>
      </section>
    </form>
  )
}

// Serve para as duas rotas:
// /admin/pedidos/novo (pedido manual) e /admin/pedidos/:id/editar.
function AdminOrderFormPage() {
  const { id } = useParams()
  const fetchData = useCallback(async () => {
    const [order, products, categories, neighborhoods] = await Promise.all([
      id ? getOrderById(id) : undefined,
      listAllProducts(),
      listCategories(),
      listNeighborhoods(),
    ])
    return { order, products, categories, neighborhoods }
  }, [id])
  const { status, data, error, reload } = useAsyncData(fetchData)

  if (status === 'loading') {
    return <StatusMessage type="loading" title="Carregando..." />
  }
  if (status === 'error') {
    return (
      <StatusMessage
        type="error"
        title="Não foi possível abrir o pedido"
        message={error.message}
        onRetry={reload}
      />
    )
  }

  const { order } = data
  if (order === null || order?.status === 'cancelado') {
    return (
      <StatusMessage
        type="empty"
        title={order ? 'Pedido cancelado' : 'Pedido não encontrado'}
        message={
          order
            ? 'Para editar, mude o status do pedido antes.'
            : 'Esse pedido não existe.'
        }
      >
        <Link to={order ? `/admin/pedidos/${id}` : '/admin/pedidos'} className="btn">
          Voltar
        </Link>
      </StatusMessage>
    )
  }

  return (
    <section className="form-page">
      <h1>{order ? `Editar pedido nº ${order.numero}` : 'Novo pedido'}</h1>
      <p>
        {order
          ? 'Mude os produtos, os dados ou os valores. Só vale depois de salvar.'
          : 'Para pedidos feitos fora do site, como pelo WhatsApp ou no balcão.'}
      </p>
      <OrderForm key={id ?? 'novo'} {...data} />
    </section>
  )
}

export default AdminOrderFormPage
