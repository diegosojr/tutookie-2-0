import { useStore } from '../hooks/useStore.js'

// Faixa no topo da loja: aberta até tal hora, ou fechada e quando abre.
function StoreStatusBar() {
  const { status } = useStore()

  return (
    <p
      className={`store-status${status && !status.open ? ' store-status--closed' : ''}`}
      role="status"
    >
      {status && (
        <>
          <span className="store-status__dot" aria-hidden="true" />
          <strong>{status.title}</strong>
          {status.detail && ` · ${status.detail}`}
          {!status.open && ' · você pode agendar seu pedido'}
        </>
      )}
    </p>
  )
}

export default StoreStatusBar
