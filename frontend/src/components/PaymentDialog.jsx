import { useEffect, useRef, useState } from 'react'
import { formatPrice } from '../utils/format.js'
import { deliveryNoun } from '../utils/orders.js'
import {
  buildWhatsAppLink,
  buildWhatsAppMessage,
  describeChange,
} from '../utils/whatsapp.js'

const TITLES = {
  pix: 'Pagar com Pix',
  cartao: 'Pagar com cartão',
  dinheiro: 'Pagar em dinheiro',
}

const BUTTON_LABELS = {
  pix: 'Enviar comprovante no WhatsApp',
  cartao: 'Combinar no WhatsApp',
  dinheiro: 'Falar no WhatsApp',
}

// Pop-up (usa o <dialog> nativo): muda conforme a forma de pagamento.
// Pix: chave para copiar + botão do WhatsApp. Cartão e dinheiro: só o WhatsApp.
function PaymentDialog({ open, order, store, onClose }) {
  const dialogRef = useRef(null)
  const [copied, setCopied] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  if (!order) return null

  const whatsappLink = buildWhatsAppLink(
    store.whatsapp,
    buildWhatsAppMessage(order),
  )

  function handleClose() {
    setCopied('')
    onClose()
  }

  async function copyKey() {
    try {
      await navigator.clipboard.writeText(store.pixChave)
      setCopied('ok')
    } catch {
      setCopied('fail')
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialog payment-dialog"
      aria-labelledby="payment-title"
      onCancel={(event) => {
        // Esc: usamos nossa própria função para fechar
        event.preventDefault()
        handleClose()
      }}
    >
      <h2 id="payment-title">{TITLES[order.pagamento]}</h2>
      <p className="payment-dialog__order">
        Pedido nº {order.numero} · Total {formatPrice(order.total)}
      </p>

      {order.pagamento === 'pix' && (
        <>
          <p>
            Copie a chave Pix abaixo, pague {formatPrice(order.total)} no app do
            seu banco e depois envie o comprovante pelo WhatsApp (a mensagem já
            vai pronta).
          </p>

          {store.pixChave ? (
            <div className="pix-box">
              <p className="pix-box__label">Chave Pix (CNPJ)</p>
              <p className="pix-box__key">{store.pixChave}</p>
              {store.pixNome && (
                <p className="pix-box__label">Nome: {store.pixNome}</p>
              )}
              <button
                type="button"
                className="btn btn--secondary btn--small"
                onClick={copyKey}
              >
                Copiar chave Pix
              </button>
              <p className="pix-box__label" role="status">
                {copied === 'ok' && 'Chave copiada!'}
                {copied === 'fail' &&
                  'Não foi possível copiar. Selecione e copie a chave acima.'}
              </p>
            </div>
          ) : (
            <p className="form-alert" role="alert">
              A chave Pix ainda não foi cadastrada. Fale com a gente pelo
              WhatsApp para pagar.
            </p>
          )}
        </>
      )}

      {order.pagamento === 'cartao' && (
        <p>
          O pagamento no cartão é combinado com a gente pelo
          WhatsApp. Toque no botão abaixo: a mensagem com o seu pedido já vai
          pronta.
        </p>
      )}

      {order.pagamento === 'dinheiro' && (
        <p>
          Você paga em dinheiro na {deliveryNoun(order).toLowerCase()}.{' '}
          {describeChange(order)}. Envie o pedido pelo WhatsApp: a mensagem já
          vai pronta.
        </p>
      )}

      <div className="dialog__actions">
        <button
          type="button"
          className="btn btn--secondary"
          onClick={handleClose}
        >
          Fechar
        </button>
        <a
          className="btn"
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
        >
          {BUTTON_LABELS[order.pagamento]}
        </a>
      </div>
    </dialog>
  )
}

export default PaymentDialog