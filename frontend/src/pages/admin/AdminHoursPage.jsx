import { useState } from 'react'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { useStore } from '../../hooks/useStore.js'
import { getStore } from '../../services/orderService.js'
import { updateStore } from '../../services/adminService.js'
import { closesNextDay, WEEKDAYS, WEEK_ORDER } from '../../utils/schedule.js'
import StatusMessage from '../../components/StatusMessage.jsx'

function HoursForm({ initial }) {
  // "setStore" atualiza na hora o aviso que aparece na loja
  const { status, setStore } = useStore()
  const [hours, setHours] = useState(initial.horarios)
  const [closedNow, setClosedNow] = useState(initial.fechadaTemporariamente)
  const [message, setMessage] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  function changeDay(weekday, changes) {
    setHours((current) =>
      current.map((day, index) =>
        index === weekday ? { ...day, ...changes } : day,
      ),
    )
    setMessage(null)
  }

  // Repete o horário da segunda-feira nos outros dias
  function copyMonday() {
    setHours((current) => current.map(() => ({ ...current[1] })))
    setMessage(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage(null)
    setSubmitting(true)
    try {
      const saved = await updateStore({
        horarios: hours,
        fechadaTemporariamente: closedNow,
      })
      setStore(saved)
      setMessage({ type: 'success', text: 'Horário de funcionamento salvo.' })
    } catch (error) {
      setMessage({ type: 'error', text: error.errors?.horarios ?? error.message })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="product-form" onSubmit={handleSubmit} noValidate>
      {status && (
        <p>
          O cliente está vendo agora:{' '}
          <span
            className={`status-tag ${status.open ? 'status-tag--yes' : 'status-tag--no'}`}
          >
            {status.title}
            {status.detail && ` · ${status.detail}`}
          </span>
        </p>
      )}

      <ul className="hours-form">
        {WEEK_ORDER.map((weekday) => {
          const day = hours[weekday]
          const name = WEEKDAYS[weekday]
          const nextDay = closesNextDay(day, weekday)
          return (
            <li key={weekday} className="hours-form__day">
              <div className="field field--check">
                <input
                  id={`dia-${weekday}`}
                  type="checkbox"
                  checked={day.aberto}
                  onChange={(event) =>
                    changeDay(weekday, { aberto: event.target.checked })
                  }
                />
                <label htmlFor={`dia-${weekday}`}>{name}</label>
              </div>

              {day.aberto ? (
                <div className="hours-form__times">
                  <label htmlFor={`abre-${weekday}`}>
                    das <span className="visually-hidden">({name}, abre)</span>
                  </label>
                  <input
                    id={`abre-${weekday}`}
                    type="time"
                    value={day.abre}
                    onChange={(event) =>
                      changeDay(weekday, { abre: event.target.value })
                    }
                  />
                  <label htmlFor={`fecha-${weekday}`}>
                    às <span className="visually-hidden">({name}, fecha)</span>
                  </label>
                  <input
                    id={`fecha-${weekday}`}
                    type="time"
                    value={day.fecha}
                    onChange={(event) =>
                      changeDay(weekday, { fecha: event.target.value })
                    }
                    aria-describedby={nextDay ? `madrugada-${weekday}` : undefined}
                  />
                  {nextDay && (
                    <span id={`madrugada-${weekday}`} className="hours-form__next">
                      fecha na madrugada de {nextDay}
                    </span>
                  )}
                </div>
              ) : (
                <span className="status-tag status-tag--no">Fechada</span>
              )}
            </li>
          )
        })}
      </ul>

      <button
        type="button"
        className="btn btn--secondary btn--small hours-form__copy"
        onClick={copyMonday}
      >
        Copiar a segunda-feira para todos os dias
      </button>
      <p className="field__hint">
        Para fechar à meia-noite, use 00:00. Para fechar de madrugada, coloque a
        hora normalmente: sexta das 14:00 às 02:00 fecha às 2h de sábado. As
        entregas agendadas seguem estes horários.
      </p>

      <div className="field field--check">
        <input
          id="fechada-agora"
          type="checkbox"
          checked={closedNow}
          onChange={(event) => {
            setClosedNow(event.target.checked)
            setMessage(null)
          }}
        />
        <label htmlFor="fechada-agora">Fechar a loja temporariamente</label>
      </div>
      <p className="field__hint">
        Use em feriados e imprevistos. A loja aparece fechada até você desmarcar
        e salvar, mesmo dentro do horário.
      </p>

      <p className="field__hint">
        Com a loja fechada, o cliente ainda pode comprar, mas precisa agendar a
        entrega.
      </p>

      {message && (
        <p
          className={`form-alert${message.type === 'success' ? ' form-alert--success' : ''}`}
          role={message.type === 'success' ? 'status' : 'alert'}
        >
          {message.text}
        </p>
      )}

      <div className="form-actions">
        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? 'Salvando...' : 'Salvar horários'}
        </button>
      </div>
    </form>
  )
}

function AdminHoursPage() {
  const store = useAsyncData(getStore)

  let content

  if (store.status === 'loading') {
    content = <StatusMessage type="loading" title="Carregando horários..." />
  } else if (store.status === 'error') {
    content = (
      <StatusMessage
        type="error"
        title="Não foi possível carregar os horários"
        message={store.error.message}
        onRetry={store.reload}
      />
    )
  } else {
    content = <HoursForm initial={store.data} />
  }

  return (
    <section className="form-page">
      <h1>Horário de funcionamento</h1>
      <p>
        Marque os dias em que a loja abre e os horários. O cliente vê no topo do
        site se a loja está aberta e até que horas.
      </p>
      {content}
    </section>
  )
}

export default AdminHoursPage
