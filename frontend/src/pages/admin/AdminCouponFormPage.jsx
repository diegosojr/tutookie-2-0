import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { listCategories } from '../../services/productService.js'
import {
  getCoupon,
  createCoupon,
  updateCoupon,
  listAllProducts,
} from '../../services/adminService.js'
import { COUPON_TYPES, COUPON_SCOPES } from '../../utils/coupon.js'
import { priceToInput } from '../../utils/productValidation.js'
import { normalizeText } from '../../utils/text.js'
import StatusMessage from '../../components/StatusMessage.jsx'

const FIELD_ORDER = [
  'codigo',
  'tipo',
  'valor',
  'escopo',
  'categorias',
  'produtos',
  'pedidoMinimo',
  'validoAte',
  'limiteUsos',
]

// Lista com caixinhas para marcar categorias ou produtos
function CheckList({ id, legend, options, selected, onToggle, error }) {
  const [search, setSearch] = useState('')
  const term = normalizeText(search.trim())
  const visible = options.filter((o) => normalizeText(o.label).includes(term))

  return (
    <fieldset
      className="check-list"
      aria-describedby={error ? `${id}-error` : undefined}
    >
      <legend>
        {legend} ({selected.length}{' '}
        {selected.length === 1 ? 'escolhido' : 'escolhidos'})
      </legend>
      <div className="field">
        <label htmlFor={id}>Buscar na lista</label>
        <input
          id={id}
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <ul>
        {visible.map((option) => (
          <li key={option.id} className="field field--check">
            <input
              id={`${id}-${option.id}`}
              type="checkbox"
              checked={selected.includes(option.id)}
              onChange={() => onToggle(option.id)}
            />
            <label htmlFor={`${id}-${option.id}`}>{option.label}</label>
          </li>
        ))}
        {visible.length === 0 && <li className="field__hint">Nada encontrado.</li>}
      </ul>
      {error && (
        <p className="field__error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </fieldset>
  )
}

// As regras são conferidas pela API, e as mensagens aparecem em cada campo.
function CouponForm({ coupon, categories, products, onSubmit, submitLabel }) {
  const [values, setValues] = useState({
    codigo: coupon?.codigo ?? '',
    tipo: coupon?.tipo ?? 'porcentagem',
    valor: coupon?.valor ? String(coupon.valor).replace('.', ',') : '',
    escopo: coupon?.escopo ?? 'todos',
    // Ignora o que já foi excluído do catálogo
    categorias: (coupon?.categorias ?? []).filter((id) =>
      categories.some((c) => c.id === id),
    ),
    produtos: (coupon?.produtos ?? []).filter((id) =>
      products.some((p) => p.id === id),
    ),
    pedidoMinimo: coupon?.pedidoMinimo ? priceToInput(coupon.pedidoMinimo) : '',
    validoAte: coupon?.validoAte ?? '',
    limiteUsos: coupon?.limiteUsos ? String(coupon.limiteUsos) : '',
    ativo: coupon?.ativo ?? true,
  })
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const freeShipping = values.tipo === 'frete_gratis'

  function setField(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setSubmitError('')
  }

  function toggle(name, id) {
    const list = values[name]
    setField(
      name,
      list.includes(id) ? list.filter((item) => item !== id) : [...list, id],
    )
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitError('')
    setErrors({})
    setSubmitting(true)

    try {
      await onSubmit(values)
    } catch (error) {
      const fieldErrors = error.errors ?? {}
      setErrors(fieldErrors)
      setSubmitError(error.message)
      const first = FIELD_ORDER.find((name) => fieldErrors[name])
      if (first) document.getElementById(`cupom-${first}`)?.focus()
      setSubmitting(false)
    }
  }

  function fieldProps(name) {
    return {
      id: `cupom-${name}`,
      name,
      value: values[name],
      onChange: (event) => setField(name, event.target.value),
      'aria-invalid': errors[name] ? 'true' : undefined,
      'aria-describedby': errors[name]
        ? `cupom-${name}-error`
        : `cupom-${name}-hint`,
    }
  }

  function renderError(name) {
    return (
      errors[name] && (
        <p className="field__error" id={`cupom-${name}-error`}>
          {errors[name]}
        </p>
      )
    )
  }

  return (
    <form className="product-form" onSubmit={handleSubmit} noValidate>
      {submitError && (
        <p className="form-alert" role="alert">
          {submitError}
        </p>
      )}

      <div className="field">
        <label htmlFor="cupom-codigo">
          Nome do cupom <span aria-hidden="true">*</span>
        </label>
        <input
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          maxLength={20}
          className="coupon-code-input"
          aria-required="true"
          {...fieldProps('codigo')}
        />
        <p className="field__hint" id="cupom-codigo-hint">
          É o que o cliente digita. Letras sem acento e números, sem espaços.
          Exemplo: NATAL10.
        </p>
        {renderError('codigo')}
      </div>

      <div className="field">
        <label htmlFor="cupom-tipo">Tipo do cupom</label>
        <select {...fieldProps('tipo')}>
          {COUPON_TYPES.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
        <p className="field__hint" id="cupom-tipo-hint">
          {freeShipping
            ? 'A taxa de entrega do pedido é zerada automaticamente.'
            : 'O desconto vale nos produtos, sem mexer na entrega. Produto em promoção recebe o desconto sobre o preço promocional.'}
        </p>
        {renderError('tipo')}
      </div>

      {!freeShipping && (
        <>
          <div className="field">
            <label htmlFor="cupom-valor">
              {values.tipo === 'porcentagem' ? 'Desconto (%)' : 'Desconto (R$)'}{' '}
              <span aria-hidden="true">*</span>
            </label>
            <input
              type="text"
              inputMode="decimal"
              aria-required="true"
              {...fieldProps('valor')}
            />
            <p className="field__hint" id="cupom-valor-hint">
              {values.tipo === 'porcentagem'
                ? 'Só o número. Exemplo: 10 para dar 10% de desconto.'
                : 'Exemplo: 5,00. O desconto nunca passa do valor dos produtos.'}
            </p>
            {renderError('valor')}
          </div>

          <div className="field">
            <label htmlFor="cupom-escopo">O desconto vale para</label>
            <select {...fieldProps('escopo')} aria-describedby={undefined}>
              {COUPON_SCOPES.map((scope) => (
                <option key={scope.value} value={scope.value}>
                  {scope.label}
                </option>
              ))}
            </select>
            {renderError('escopo')}
          </div>

          {values.escopo === 'categorias' && (
            <CheckList
              key="categorias"
              id="cupom-categorias"
              legend="Categorias"
              options={categories.map((c) => ({ id: c.id, label: c.nome }))}
              selected={values.categorias}
              onToggle={(id) => toggle('categorias', id)}
              error={errors.categorias}
            />
          )}

          {values.escopo === 'produtos' && (
            <CheckList
              key="produtos"
              id="cupom-produtos"
              legend="Produtos"
              options={products.map((p) => ({ id: p.id, label: p.nome }))}
              selected={values.produtos}
              onToggle={(id) => toggle('produtos', id)}
              error={errors.produtos}
            />
          )}
        </>
      )}

      <div className="field">
        <label htmlFor="cupom-pedidoMinimo">Pedido mínimo (R$, opcional)</label>
        <input type="text" inputMode="decimal" {...fieldProps('pedidoMinimo')} />
        <p className="field__hint" id="cupom-pedidoMinimo-hint">
          Valor mínimo em produtos, sem contar a entrega. Vazio = sem mínimo.
        </p>
        {renderError('pedidoMinimo')}
      </div>

      <div className="field">
        <label htmlFor="cupom-validoAte">Válido até (opcional)</label>
        <input type="date" {...fieldProps('validoAte')} />
        <p className="field__hint" id="cupom-validoAte-hint">
          O cupom funciona até o fim desse dia. Vazio = não vence.
        </p>
        {renderError('validoAte')}
      </div>

      <div className="field">
        <label htmlFor="cupom-limiteUsos">Limite de usos (opcional)</label>
        <input type="text" inputMode="numeric" {...fieldProps('limiteUsos')} />
        <p className="field__hint" id="cupom-limiteUsos-hint">
          Quantos pedidos podem usar o cupom, somando todos os clientes. Vazio =
          sem limite.
        </p>
        {renderError('limiteUsos')}
      </div>

      <div className="field field--check">
        <input
          id="cupom-ativo"
          type="checkbox"
          checked={values.ativo}
          onChange={(event) => setField('ativo', event.target.checked)}
        />
        <label htmlFor="cupom-ativo">Cupom ativo (o cliente pode usar)</label>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? 'Salvando...' : submitLabel}
        </button>
        <Link to="/admin/cupons" className="btn btn--secondary">
          Cancelar
        </Link>
      </div>
    </form>
  )
}

// Serve para as duas rotas:
// /admin/cupons/novo (cadastro) e /admin/cupons/:id/editar (edição).
function AdminCouponFormPage() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()

  const fetchData = useCallback(async () => {
    const [coupon, categories, products] = await Promise.all([
      id ? getCoupon(id) : null,
      listCategories(),
      listAllProducts(),
    ])
    return { coupon, categories, products }
  }, [id])
  const data = useAsyncData(fetchData)

  async function handleSubmit(values) {
    const saved = isEditing
      ? await updateCoupon(id, values)
      : await createCoupon(values)

    navigate('/admin/cupons', {
      state: {
        feedback: {
          type: 'success',
          text: `Cupom "${saved.codigo}" ${isEditing ? 'atualizado' : 'criado'} com sucesso.`,
        },
      },
    })
  }

  let content

  if (data.status === 'loading') {
    content = <StatusMessage type="loading" title="Carregando formulário..." />
  } else if (data.status === 'error') {
    content = (
      <StatusMessage
        type="error"
        title="Não foi possível carregar o formulário"
        message={data.error.message}
        onRetry={data.reload}
      />
    )
  } else if (isEditing && !data.data.coupon) {
    content = (
      <StatusMessage
        type="empty"
        title="Cupom não encontrado"
        message="Esse cupom não existe ou já foi excluído."
      >
        <Link to="/admin/cupons" className="btn">
          Voltar para a lista
        </Link>
      </StatusMessage>
    )
  } else {
    content = (
      <CouponForm
        key={id ?? 'novo'}
        coupon={data.data.coupon}
        categories={data.data.categories}
        products={data.data.products}
        onSubmit={handleSubmit}
        submitLabel={isEditing ? 'Salvar alterações' : 'Criar cupom'}
      />
    )
  }

  return (
    <section className="form-page">
      <h1>{isEditing ? 'Editar cupom' : 'Novo cupom'}</h1>
      {content}
    </section>
  )
}

export default AdminCouponFormPage
