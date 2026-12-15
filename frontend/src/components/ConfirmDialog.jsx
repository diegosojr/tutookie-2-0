import { useEffect, useId, useRef } from 'react'

// Janela de confirmação (usa o <dialog> nativo do navegador).
// O navegador já prende o foco do teclado dentro dela e fecha com Esc.
function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  busyLabel = 'Excluindo...',
  busy = false,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null)
  // Pode haver mais de uma janela na mesma tela
  const id = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-message`}
      onCancel={(event) => {
        // Esc: usamos nossa própria função para fechar
        event.preventDefault()
        if (!busy) onCancel()
      }}
    >
      <h2 id={`${id}-title`}>{title}</h2>
      <p id={`${id}-message`}>{message}</p>
      <div className="dialog__actions">
        <button
          type="button"
          className="btn btn--secondary"
          onClick={onCancel}
          disabled={busy}
          autoFocus
        >
          Cancelar
        </button>
        <button
          type="button"
          className="btn btn--danger"
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? busyLabel : confirmLabel}
        </button>
      </div>
    </dialog>
  )
}

export default ConfirmDialog