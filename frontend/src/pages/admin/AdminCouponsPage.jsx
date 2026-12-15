import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import {
  listCoupons,
  updateCoupon,
  deleteCoupon,
} from '../../services/adminService.js'
import { formatPrice } from '../../utils/format.js'
import { describeCoupon } from '../../utils/coupon.js'
import { toLocalDateString } from '../../utils/schedule.js'
import StatusMessage from '../../components/StatusMessage.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'

const formatDate = (dateText) => dateText.split('-').reverse().join('/')

function describeScope(coupon) {
  if (coupon.tipo === 'frete_gratis') return 'Entrega'
  if (coupon.escopo === 'categorias') {
    const total = coupon.categorias.length
    return total === 1 ? '1 categoria' : `${total} categorias`
  }
  if (coupon.escopo === 'produtos') {
    const total = coupon.produtos.length
    return total === 1 ? '1 produto' : `${total} produtos`
  }
  return 'Todo o site'
}

// O cliente consegue usar o cupom agora?
function couponState(coupon, today) {
  if (!coupon.ativo) return { label: 'Desativado', className: 'status-tag--no' }
  if (coupon.validoAte && coupon.validoAte < today)
    return { label: 'Vencido', className: 'status-tag--no' }
  if (coupon.limiteUsos !== null && coupon.usos >= coupon.limiteUsos)
    return { label: 'Esgotado', className: 'status-tag--no' }
  return { label: 'Ativo', className: 'status-tag--yes' }
}

function AdminCouponsPage() {
  const location = useLocation()
  const coupons = useAsyncData(listCoupons)
  const [today] = useState(() => toLocalDateString(Date.now()))
  const [feedback, setFeedback] = useState(
    () => location.state?.feedback ?? null,
  )
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  async function handleToggle(coupon) {
    setFeedback(null)
    try {
      await updateCoupon(coupon.id, { ativo: !coupon.ativo })
      setFeedback({
        type: 'success',
        text: `Cupom "${coupon.codigo}" ${coupon.ativo ? 'desativado' : 'ativado'}.`,
      })
      coupons.reload()
    } catch (error) {
      setFeedback({ type: 'error', text: error.message })
    }
  }

  async function confirmDelete() {
    setDeleting(true)
    try {
      await deleteCoupon(toDelete.id)
      setFeedback({ type: 'success', text: `Cupom "${toDelete.codigo}" excluído.` })
      coupons.reload()
    } catch (error) {
      setFeedback({ type: 'error', text: error.message })
    } finally {
      setDeleting(false)
      setToDelete(null)
    }
  }

  let content

  if (coupons.status === 'loading') {
    content = <StatusMessage type="loading" title="Carregando cupons..." />
  } else if (coupons.status === 'error') {
    content = (
      <StatusMessage
        type="error"
        title="Não foi possível carregar os cupons"
        message={coupons.error.message}
        onRetry={coupons.reload}
      />
    )
  } else if (coupons.data.length === 0) {
    content = (
      <StatusMessage
        type="empty"
        title="Nenhum cupom criado"
        message="Crie cupons de desconto ou de frete grátis para os seus clientes."
      >
        <Link to="/admin/cupons/novo" className="btn">
          Criar cupom
        </Link>
      </StatusMessage>
    )
  } else {
    content = (
      <div
        className="table-wrap"
        role="region"
        aria-label="Tabela de cupons"
        tabIndex={0}
      >
        <table className="admin-table">
          <caption className="visually-hidden">Cupons da loja</caption>
          <thead>
            <tr>
              <th scope="col">Cupom</th>
              <th scope="col">Desconto</th>
              <th scope="col">Vale para</th>
              <th scope="col">Pedido mínimo</th>
              <th scope="col">Validade</th>
              <th scope="col">Usos</th>
              <th scope="col">Situação</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            {coupons.data.map((coupon) => {
              const state = couponState(coupon, today)
              return (
                <tr key={coupon.id}>
                  <th scope="row" className="admin-table__name">
                    {coupon.codigo}
                  </th>
                  <td>{describeCoupon(coupon)}</td>
                  <td>{describeScope(coupon)}</td>
                  <td>
                    {coupon.pedidoMinimo > 0
                      ? formatPrice(coupon.pedidoMinimo)
                      : 'Sem mínimo'}
                  </td>
                  <td>
                    {coupon.validoAte
                      ? `Até ${formatDate(coupon.validoAte)}`
                      : 'Não vence'}
                  </td>
                  <td>
                    {coupon.usos}
                    {coupon.limiteUsos !== null && ` de ${coupon.limiteUsos}`}
                  </td>
                  <td>
                    <span className={`status-tag ${state.className}`}>
                      {state.label}
                    </span>
                  </td>
                  <td>
                    <div className="admin-table__actions">
                      <Link
                        to={`/admin/cupons/${coupon.id}/editar`}
                        className="btn btn--secondary btn--small"
                        aria-label={`Editar o cupom ${coupon.codigo}`}
                      >
                        Editar
                      </Link>
                      <button
                        type="button"
                        className="btn btn--secondary btn--small"
                        onClick={() => handleToggle(coupon)}
                        aria-label={`${coupon.ativo ? 'Desativar' : 'Ativar'} o cupom ${coupon.codigo}`}
                      >
                        {coupon.ativo ? 'Desativar' : 'Ativar'}
                      </button>
                      <button
                        type="button"
                        className="btn btn--danger btn--small"
                        onClick={() => setToDelete(coupon)}
                        aria-label={`Excluir o cupom ${coupon.codigo}`}
                      >
                        Excluir
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <>
      <div className="page-actions">
        <h1>Cupons</h1>
        <Link to="/admin/cupons/novo" className="btn">
          Criar cupom
        </Link>
      </div>

      {feedback && (
        <p
          className={`form-alert${feedback.type === 'success' ? ' form-alert--success' : ''}`}
          role={feedback.type === 'success' ? 'status' : 'alert'}
        >
          {feedback.text}
        </p>
      )}

      {content}

      <ConfirmDialog
        open={toDelete !== null}
        title="Excluir cupom?"
        message={
          toDelete
            ? `O cupom "${toDelete.codigo}" deixa de funcionar. Os pedidos que já usaram não mudam.`
            : ''
        }
        confirmLabel="Excluir"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  )
}

export default AdminCouponsPage
