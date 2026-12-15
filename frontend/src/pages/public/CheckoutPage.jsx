import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../../hooks/useAuth.js'
import { useCart } from '../../hooks/useCart.js'
import { useStore } from '../../hooks/useStore.js'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import {
  listNeighborhoods,
  getMyLastOrder,
  checkCoupon,
  createOrder,
  saveLastOrder,
  saveCustomer,
  getSavedCustomer,
} from '../../services/orderService.js'
import { formatPrice } from '../../utils/format.js'
import { describeCoupon } from '../../utils/coupon.js'
import { describeDetails } from '../../utils/product.js'
import { isPickup as isPickupOrder } from '../../utils/orders.js'
import StatusMessage from '../../components/StatusMessage.jsx'
import {
  availableSlots,
  earliestDate,
  latestDate,
  describeDay,
  formatLead,
} from '../../utils/schedule.js'

const FIELD_ORDER = [
  'nome',
  'telefone',
  'tipoEntrega',
  'rua',
  'numero',
  'complemento',
  'bairroId',
  'referencia',
  'dataAgendamento',
  'horaAgendamento',
  'cupom',
  'pagamento',
  'trocoPara',
  'observacao',
]

const PAYMENTS = [
  { value: 'pix', label: 'Pix (comprovante pelo WhatsApp)' },
  { value: 'cartao', label: 'Cartão (combinado pelo WhatsApp)' },
  { value: 'dinheiro', label: 'Dinheiro' },
]

const EMPTY_VALUES = {
  nome: '',
  telefone: '',
  rua: '',
  numero: '',
  complemento: '',
  bairroId: '',
  referencia: '',
  tipoEntrega: 'entrega',
  pagamento: '',
  trocoPara: '',
  observacao: '',
  cupom: '',
  entregaTipo: 'imediata',
  dataAgendamento: '',
  horaAgendamento: '',
}

// Dados que já vêm preenchidos: último pedido da conta > dados salvos no
// navegador > só o nome da conta.
function buildInitialValues(user, neighborhoods, lastOrder) {
  // O último pedido pode ter sido de retirada, sem endereço
  if (lastOrder && !isPickupOrder(lastOrder)) {
    const sameNeighborhood = neighborhoods.find(
      (n) => n.nome.toLowerCase() === lastOrder.endereco.bairro.toLowerCase(),
    )
    return {
      ...EMPTY_VALUES,
      nome: lastOrder.cliente.nome,
      telefone: lastOrder.cliente.telefone,
      rua: lastOrder.endereco.rua,
      numero: lastOrder.endereco.numero,
      complemento: lastOrder.endereco.complemento,
      referencia: lastOrder.endereco.referencia,
      bairroId: sameNeighborhood?.id ?? '',
    }
  }

  const saved = getSavedCustomer()
  if (saved) {
    const stillExists = neighborhoods.some((n) => n.id === saved.bairroId)
    return {
      ...EMPTY_VALUES,
      nome: lastOrder?.cliente.nome ?? saved.nome ?? '',
      telefone: lastOrder?.cliente.telefone ?? saved.telefone ?? '',
      rua: saved.rua ?? '',
      numero: saved.numero ?? '',
      complemento: saved.complemento ?? '',
      referencia: saved.referencia ?? '',
      bairroId: stillExists ? saved.bairroId : '',
    }
  }

  return {
    ...EMPTY_VALUES,
    nome: lastOrder?.cliente.nome ?? user?.nome ?? '',
    telefone: lastOrder?.cliente.telefone ?? '',
  }
}

function CheckoutForm({ user, neighborhoods, lastOrder }) {
  const navigate = useNavigate()
  const { items, subtotal, clear, requiresSchedule, scheduleLeadHours } =
    useCart()
  const { store, status, refreshStore } = useStore()

  const [values, setValues] = useState(() =>
    buildInitialValues(user, neighborhoods, lastOrder),
  )
  // Cupom aceito pela API: { codigo, tipo, valor, desconto, freteGratis }
  const [coupon, setCoupon] = useState(null)
  const [checkingCoupon, setCheckingCoupon] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Retirada: só se a loja ativou no painel. Sem bairros, é a única opção.
  const isPickup =
    store.retiradaAtiva &&
    (values.tipoEntrega === 'retirada' || neighborhoods.length === 0)
  const tipoEntrega = isPickup ? 'retirada' : 'entrega'

  // A taxa vem do bairro escolhido (o servidor confere de novo ao fechar)
  const selected = neighborhoods.find((n) => n.id === values.bairroId)
  const fee =
    selected && !isPickup && !coupon?.freteGratis ? selected.taxa : 0
  const discount = coupon?.desconto ?? 0
  const total = Math.round((subtotal - discount + fee) * 100) / 100

  // Produto sob encomenda ou loja fechada: só com agendamento
  const hours = store.horarios
  const mustSchedule = requiresSchedule || !status.open
  const scheduled = mustSchedule || values.entregaTipo === 'agendada'
  const slots = availableSlots(values.dataAgendamento, scheduleLeadHours, hours)
  const cartItems = items.map((item) => ({
    produtoId: item.productId,
    quantidade: item.quantidade,
    escolhas: item.escolhas.map(({ produtoId, quantidade }) => ({
      produtoId,
      quantidade,
    })),
    complementos: item.complementos.map(({ opcaoId }) => opcaoId),
  }))

  function handleChange(event) {
    const { name, value } = event.target
    // Na retirada não há frete: o cupom de frete grátis deixa de valer
    if (name === 'tipoEntrega' && value === 'retirada' && coupon?.freteGratis) {
      removeCoupon()
    }
    setValues((current) => {
      const next = { ...current, [name]: value }
      // Se mudou a data e o horário escolhido não existe nela, limpa o horário
      if (
        name === 'dataAgendamento' &&
        !availableSlots(value, scheduleLeadHours, hours).includes(
          next.horaAgendamento,
        )
      ) {
        next.horaAgendamento = ''
      }
      return next
    })
    setErrors((current) => ({ ...current, [name]: undefined, itens: undefined }))
    setSubmitError('')
  }

  async function applyCoupon() {
    setErrors((current) => ({ ...current, cupom: undefined }))
    setCheckingCoupon(true)
    try {
      const result = await checkCoupon(values.cupom, cartItems, tipoEntrega)
      setCoupon(result)
      setValues((current) => ({ ...current, cupom: result.codigo }))
    } catch (error) {
      setErrors((current) => ({
        ...current,
        cupom: error.errors?.cupom ?? error.message,
      }))
    } finally {
      setCheckingCoupon(false)
    }
  }

  function removeCoupon() {
    setCoupon(null)
    setValues((current) => ({ ...current, cupom: '' }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setErrors({})
    setSubmitError('')
    setSubmitting(true)

    try {
      // Quem valida tudo (e calcula preços, taxa e total) é a API
      const order = await createOrder({
        ...values,
        tipoEntrega,
        dataAgendamento: scheduled ? values.dataAgendamento : '',
        horaAgendamento: scheduled ? values.horaAgendamento : '',
        itens: cartItems,
      })

      saveLastOrder(order)
      saveCustomer({
        nome: values.nome,
        telefone: values.telefone,
        rua: values.rua,
        numero: values.numero,
        complemento: values.complemento,
        referencia: values.referencia,
        bairroId: values.bairroId,
      })
      clear()
      navigate('/pedido-realizado', { replace: true, state: { justPlaced: true } })
    } catch (error) {
      const fieldErrors = error.errors ?? {}
      setErrors(fieldErrors)
      setSubmitError(fieldErrors.itens ?? error.message)
      // O cupom deixou de valer: tira o desconto do resumo
      if (fieldErrors.cupom) setCoupon(null)
      // A API pediu agendamento (a loja acabou de fechar, por exemplo)
      if (fieldErrors.tipoEntrega) refreshStore()
      if (fieldErrors.dataAgendamento) {
        setValues((current) => ({ ...current, entregaTipo: 'agendada' }))
        refreshStore()
      }
      const first = FIELD_ORDER.find((name) => fieldErrors[name])
      if (first) document.getElementById(`pedido-${first}`)?.focus()
      setSubmitting(false)
    }
  }

  function fieldProps(name) {
    return {
      id: `pedido-${name}`,
      name,
      value: values[name],
      onChange: handleChange,
      'aria-invalid': errors[name] ? 'true' : undefined,
      'aria-describedby': errors[name] ? `pedido-${name}-error` : undefined,
    }
  }

  function renderError(name) {
    return (
      errors[name] && (
        <p className="field__error" id={`pedido-${name}-error`}>
          {errors[name]}
        </p>
      )
    )
  }

  return (
    <div className="checkout">
      <form className="checkout__form" onSubmit={handleSubmit} noValidate>
        {!user && (
          <p className="field__hint">
            Já tem conta?{' '}
            <Link to="/login" state={{ from: '/finalizar-compra' }}>
              Entre
            </Link>{' '}
            para preencher mais rápido. Ou finalize sem conta, é só preencher
            abaixo.
          </p>
        )}

        {submitError && (
          <p className="form-alert" role="alert">
            {submitError}
            {errors.itens && (
              <>
                {' '}
                <Link to="/carrinho">Voltar ao carrinho</Link>
              </>
            )}
          </p>
        )}

        <fieldset>
          <legend>Seus dados</legend>
          <div className="checkout__fields">
            <div className="field">
              <label htmlFor="pedido-nome">Nome</label>
              <input type="text" autoComplete="name" {...fieldProps('nome')} />
              {renderError('nome')}
            </div>

            <div className="field">
              <label htmlFor="pedido-telefone">Telefone (com DDD)</label>
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="(83) 99999-9999"
                {...fieldProps('telefone')}
              />
              {renderError('telefone')}
            </div>
          </div>
        </fieldset>

        {store.retiradaAtiva && (
          <fieldset>
            <legend>Como você quer receber?</legend>
            <div className="pay-options">
              {neighborhoods.length > 0 && (
                <label className="pay-option">
                  <input
                    type="radio"
                    name="tipoEntrega"
                    id="pedido-tipoEntrega"
                    value="entrega"
                    checked={!isPickup}
                    onChange={handleChange}
                  />
                  Receber em casa (entrega)
                </label>
              )}
              <label className="pay-option">
                <input
                  type="radio"
                  name="tipoEntrega"
                  value="retirada"
                  checked={isPickup}
                  onChange={handleChange}
                />
                Retirar no local (sem taxa)
              </label>
            </div>
            {isPickup && (
              <p className="pickup-address">
                <strong>Retirar em:</strong> {store.retiradaEndereco}
                {store.retiradaReferencia && (
                  <>
                    <br />
                    Referência: {store.retiradaReferencia}
                  </>
                )}
              </p>
            )}
          </fieldset>
        )}
        {errors.tipoEntrega && (
          <p className="field__error">{errors.tipoEntrega}</p>
        )}

        {!isPickup && (
          <fieldset>
            <legend>Endereço de entrega</legend>
            <div className="checkout__fields">
              <div className="field">
                <label htmlFor="pedido-rua">Rua</label>
                <input type="text" autoComplete="address-line1" {...fieldProps('rua')} />
                {renderError('rua')}
              </div>

              <div className="form-row">
                <div className="field">
                  <label htmlFor="pedido-numero">Número</label>
                  <input type="text" autoComplete="off" {...fieldProps('numero')} />
                  {renderError('numero')}
                </div>

                <div className="field">
                  <label htmlFor="pedido-complemento">Complemento (opcional)</label>
                  <input type="text" autoComplete="address-line2" {...fieldProps('complemento')} />
                  {renderError('complemento')}
                </div>
              </div>

              <div className="field">
                <label htmlFor="pedido-bairroId">Bairro</label>
                <select {...fieldProps('bairroId')}>
                  <option value="">Selecione o bairro</option>
                  {/* Sem o preço: a taxa só aparece no resumo, depois da escolha */}
                  {neighborhoods.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.nome}
                    </option>
                  ))}
                </select>
                {renderError('bairroId')}
              </div>

              <div className="field">
                <label htmlFor="pedido-referencia">Ponto de referência</label>
                <input
                  type="text"
                  autoComplete="off"
                  placeholder="Exemplo: ao lado da padaria"
                  {...fieldProps('referencia')}
                />
                {renderError('referencia')}
              </div>
            </div>
          </fieldset>
        )}
        <fieldset>
          <legend>
            {isPickup ? 'Quando você quer retirar?' : 'Quando você quer receber?'}
          </legend>
          <div className="pay-options">
            <label className="pay-option">
              <input
                type="radio"
                name="entregaTipo"
                value="imediata"
                checked={!scheduled}
                onChange={handleChange}
                disabled={mustSchedule}
              />
              Assim que possível
            </label>
            <label className="pay-option">
              <input
                type="radio"
                name="entregaTipo"
                value="agendada"
                checked={scheduled}
                onChange={handleChange}
              />
              Agendar data e horário
            </label>
          </div>

          {requiresSchedule && (
            <p className="field__hint">
              Seu carrinho tem produtos sob encomenda: é preciso agendar com pelo
              menos {formatLead(scheduleLeadHours)} de antecedência.
            </p>
          )}

          {!status.open && (
            <p className="field__hint">
              {status.title}
              {status.detail && ` (${status.detail})`}. Escolha a data e o
              horário.
            </p>
          )}

          {scheduled && (
            <>
              <div className="form-row schedule-fields">
                <div className="field">
                  <label htmlFor="pedido-dataAgendamento">Data</label>
                  <input
                    type="date"
                    min={earliestDate(scheduleLeadHours, hours)}
                    max={latestDate()}
                    {...fieldProps('dataAgendamento')}
                  />
                  {renderError('dataAgendamento')}
                </div>

                <div className="field">
                  <label htmlFor="pedido-horaAgendamento">Horário</label>
                  <select
                    {...fieldProps('horaAgendamento')}
                    disabled={!values.dataAgendamento}
                  >
                    <option value="">
                      {!values.dataAgendamento
                        ? 'Escolha a data primeiro'
                        : slots.length > 0
                          ? 'Selecione o horário'
                          : 'Sem horários nesta data'}
                    </option>
                    {slots.map((time) => (
                      <option key={time} value={time}>
                        {time}
                      </option>
                    ))}
                  </select>
                  {renderError('horaAgendamento')}
                </div>
              </div>
              <p className="field__hint">
                {values.dataAgendamento
                  ? describeDay(values.dataAgendamento, hours, slots.length > 0)
                  : 'Os horários seguem o funcionamento da loja em cada dia.'}
              </p>
            </>
          )}
        </fieldset>
        <fieldset>
          <legend>Tem um cupom de desconto?</legend>
          {coupon ? (
            <p className="coupon-applied" role="status">
              <span>
                Cupom <strong>{coupon.codigo}</strong> aplicado:{' '}
                {describeCoupon(coupon)}
              </span>
              <button type="button" className="link-button" onClick={removeCoupon}>
                Remover
              </button>
            </p>
          ) : (
            <div className="field">
              <label htmlFor="pedido-cupom">Cupom (opcional)</label>
              <div className="coupon-form">
                <input
                  type="text"
                  autoComplete="off"
                  autoCapitalize="characters"
                  maxLength={20}
                  placeholder="Digite seu cupom"
                  {...fieldProps('cupom')}
                  onKeyDown={(event) => {
                    // Enter aqui aplica o cupom em vez de finalizar o pedido
                    if (event.key !== 'Enter') return
                    event.preventDefault()
                    if (values.cupom.trim() && !checkingCoupon) applyCoupon()
                  }}
                />
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={applyCoupon}
                  disabled={checkingCoupon || !values.cupom.trim()}
                >
                  {checkingCoupon ? 'Conferindo...' : 'Aplicar'}
                </button>
              </div>
              {renderError('cupom')}
            </div>
          )}
        </fieldset>
        <fieldset>
          <legend>Forma de pagamento</legend>
          <div className="pay-options">
            {PAYMENTS.map((payment, index) => (
              <label key={payment.value} className="pay-option">
                <input
                  type="radio"
                  name="pagamento"
                  id={index === 0 ? 'pedido-pagamento' : undefined}
                  value={payment.value}
                  checked={values.pagamento === payment.value}
                  onChange={handleChange}
                  aria-describedby={errors.pagamento ? 'pedido-pagamento-error' : undefined}
                />
                {payment.label}
              </label>
            ))}
          </div>
          {renderError('pagamento')}
          {values.pagamento === 'dinheiro' && (
            <div className="field change-field">
              <label htmlFor="pedido-trocoPara">
                Precisa de troco para quanto? (R$)
              </label>
              <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="Exemplo: 50,00"
                {...fieldProps('trocoPara')}
              />
              <p className="field__hint">
                Deixe vazio se não precisar de troco.
              </p>
              {renderError('trocoPara')}
            </div>
          )}
        </fieldset>

        <div className="field">
          <label htmlFor="pedido-observacao">Observações (opcional)</label>
          <textarea maxLength={200} {...fieldProps('observacao')} />
          {renderError('observacao')}
        </div>

        <p className="field__hint">
          Ao finalizar, seus dados são usados como explica a nossa{' '}
          <Link to="/privacidade">política de privacidade</Link>.
        </p>
        <button type="submit" className="btn btn--block" disabled={submitting}>
          {submitting ? 'Enviando pedido...' : 'Finalizar pedido'}
        </button>
      </form>

      <aside className="summary" aria-labelledby="resumo-title">
        <h2 id="resumo-title">Resumo do pedido</h2>
        <ul className="summary__lines">
          {items.map((item) => (
            <li key={item.key} className="summary__row">
              <span>
                {item.quantidade}x {item.nome}
                {describeDetails(item) && (
                  <span className="item-choices">
                    {describeDetails(item)}
                  </span>
                )}
              </span>
              <span>{formatPrice(item.preco * item.quantidade)}</span>
            </li>
          ))}
        </ul>

        <p className="summary__row">
          <span>Subtotal</span>
          <span>{formatPrice(subtotal)}</span>
        </p>
        {discount > 0 && (
          <p className="summary__row summary__row--discount">
            <span>Desconto ({coupon.codigo})</span>
            <span>− {formatPrice(discount)}</span>
          </p>
        )}
        <p className="summary__row">
          <span>{isPickup ? 'Retirada no local' : 'Entrega'}</span>
          <span>
            {isPickup
              ? 'Sem taxa'
              : coupon?.freteGratis
              ? 'Grátis'
              : selected
                ? formatPrice(fee)
                : 'Selecione o bairro'}
          </span>
        </p>
        <p className="summary__row summary__row--total">
          <span>Total</span>
          <span>{formatPrice(total)}</span>
        </p>
        <p className="summary__note">
          Depois de finalizar, você envia o pedido pelo WhatsApp para
          confirmarmos o pagamento.
        </p>
        <Link to="/carrinho" className="link-button">
          Voltar ao carrinho
        </Link>
      </aside>
    </div>
  )
}

function CheckoutPage() {
  const { user } = useAuth()
  const { items, hasProblems, refreshCart } = useCart()
  const { store, refreshStore } = useStore()

  // Confere o horário de funcionamento e os preços ao abrir a página
  useEffect(() => {
    refreshStore()
    refreshCart()
  }, [refreshStore, refreshCart])

  const neighborhoods = useAsyncData(listNeighborhoods)

  // Cliente logado: busca o último pedido para preencher os dados
  const loadLastOrder = useCallback(
    () => (user ? getMyLastOrder() : Promise.resolve(null)),
    [user],
  )
  const lastOrder = useAsyncData(loadLastOrder)

  const header = (
    <header className="page-header">
      <h1>Finalizar compra</h1>
    </header>
  )

  if (items.length === 0) {
    return (
      <>
        {header}
        <StatusMessage
          type="empty"
          title="Seu carrinho está vazio"
          message="Adicione produtos antes de finalizar a compra."
        >
          <Link to="/produtos" className="btn">
            Ver produtos
          </Link>
        </StatusMessage>
      </>
    )
  }

  if (neighborhoods.status === 'loading' || lastOrder.status === 'loading') {
    return (
      <>
        {header}
        <StatusMessage type="loading" title="Carregando..." />
      </>
    )
  }

  if (neighborhoods.status === 'error') {
    return (
      <>
        {header}
        <StatusMessage
          type="error"
          title="Não foi possível carregar os bairros"
          message={neighborhoods.error.message}
          onRetry={neighborhoods.reload}
        />
      </>
    )
  }

  // O horário de funcionamento ainda não chegou (ou a API falhou)
  if (!store) {
    return (
      <>
        {header}
        <StatusMessage
          type="loading"
          title="Carregando..."
          onRetry={refreshStore}
        />
      </>
    )
  }

  const active = neighborhoods.data.filter((n) => n.ativo)

  if (active.length === 0 && !store.retiradaAtiva) {
    return (
      <>
        {header}
        <StatusMessage
          type="empty"
          title="Entrega indisponível no momento"
          message="Ainda não há bairros atendidos. Volte em breve."
        />
      </>
    )
  }

  return (
    <>
      {header}
      {hasProblems && (
        <p className="form-alert" role="alert">
          Um produto do carrinho mudou ou ficou indisponível.{' '}
          <Link to="/carrinho">Revisar o carrinho</Link>
        </p>
      )}
      <CheckoutForm user={user} neighborhoods={active} lastOrder={lastOrder.data} />
    </>
  )
}

export default CheckoutPage