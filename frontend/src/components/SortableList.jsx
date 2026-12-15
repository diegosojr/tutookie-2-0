import { useEffect, useRef, useState } from 'react'

const EDGE = 90 // distância da borda da tela em que a página começa a rolar
const SCROLL_STEP = 10

function move(items, from, to) {
  const next = [...items]
  next.splice(to, 0, next.splice(from, 1)[0])
  return next
}

// Lista que muda de ordem arrastando (mouse ou dedo) ou pelas setas.
// Cada item tem "id", "nome" e, se quiser, "detalhe".
function SortableList({ items, onChange, disabled = false, label }) {
  const listRef = useRef(null)
  const latest = useRef({ items, onChange })
  const [draggingId, setDraggingId] = useState(null)
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    latest.current = { items, onChange }
  })

  // Os eventos ficam na janela: o item muda de lugar na página enquanto é
  // arrastado, e nele o navegador poderia perder o movimento.
  useEffect(() => {
    if (draggingId === null) return undefined
    let startY = null
    let pointerY = null
    let frame = 0

    function place() {
      const { items: current, onChange: change } = latest.current
      const from = current.findIndex((item) => item.id === draggingId)
      const rows = [...(listRef.current?.children ?? [])]
      if (from < 0 || rows.length !== current.length) return
      // A nova posição é a quantidade de itens que ficaram acima do ponteiro
      const to = rows.filter((row, index) => {
        if (index === from) return false
        const box = row.getBoundingClientRect()
        return box.top + box.height / 2 < pointerY
      }).length
      if (to !== from) change(move(current, from, to))
    }

    function tick() {
      if (pointerY !== null) {
        // Só rola para o lado em que o item está sendo levado
        const bottom = window.innerHeight - EDGE
        if (pointerY < EDGE && pointerY < startY) window.scrollBy(0, -SCROLL_STEP)
        if (pointerY > bottom && pointerY > startY) window.scrollBy(0, SCROLL_STEP)
        place()
      }
      frame = requestAnimationFrame(tick)
    }

    const onMove = (event) => {
      pointerY = event.clientY
      startY ??= pointerY
    }
    const stop = () => {
      if (pointerY !== null) place()
      setDraggingId(null)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
    }
  }, [draggingId])

  function step(index, to) {
    onChange(move(items, index, to))
    setAnnouncement(`${items[index].nome}: posição ${to + 1} de ${items.length}.`)
  }

  return (
    <>
      <ol
        className={`sortable${draggingId === null ? '' : ' is-dragging'}`}
        ref={listRef}
        aria-label={label}
      >
        {items.map((item, index) => (
          <li
            key={item.id}
            className={`sortable__item${item.id === draggingId ? ' is-dragging' : ''}`}
          >
            <div
              className="sortable__grab"
              onPointerDown={(event) => {
                if (disabled || event.button !== 0) return
                // Com o dedo, só a alça arrasta: o resto da linha rola a página
                const onHandle = event.target.closest('.sortable__handle')
                if (event.pointerType === 'touch' && !onHandle) return
                event.preventDefault()
                listRef.current.setPointerCapture(event.pointerId)
                setDraggingId(item.id)
              }}
            >
              <span className="sortable__handle" aria-hidden="true">
                ⠿
              </span>
              <span className="sortable__position">{index + 1}</span>
              <span className="sortable__text">
                <strong>{item.nome}</strong>
                {item.detalhe && <small>{item.detalhe}</small>}
              </span>
            </div>
            <div className="sortable__buttons">
              <button
                type="button"
                aria-label={`Subir ${item.nome}`}
                aria-disabled={disabled || index === 0}
                onClick={() => !disabled && index > 0 && step(index, index - 1)}
              >
                ↑
              </button>
              <button
                type="button"
                aria-label={`Descer ${item.nome}`}
                aria-disabled={disabled || index === items.length - 1}
                onClick={() =>
                  !disabled && index < items.length - 1 && step(index, index + 1)
                }
              >
                ↓
              </button>
            </div>
          </li>
        ))}
      </ol>
      <p className="visually-hidden" role="status">
        {announcement}
      </p>
    </>
  )
}

export default SortableList
