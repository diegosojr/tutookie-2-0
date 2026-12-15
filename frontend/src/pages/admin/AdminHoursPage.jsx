import { useState } from 'react'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { useStore } from '../../hooks/useStore.js'
import { getStore } from '../../services/orderService.js'
import { updateStore } from '../../services/adminService.js'
import {
  closesNextDay,
  MAX_PERIODS,
  WEEKDAYS,
  WEEK_ORDER,
} from '../../utils/schedule.js'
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

  // O horário 0 é o principal do dia; os outros ficam em "extras"
  function changePeriod(weekday, index, changes) {
    if (index === 0) return changeDay(weekday, changes)
    const extras = hours[weekday].extras.map((period, i) =>
      i === index - 1 ? { ...period, ...changes } : period,
    )
    changeDay(weekday, { extras })
  }

  function addPeriod(weekday) {
    changeDay(weekday, {
      extras: [...hours[weekday].extras, { abre: '', fecha: '' }],
    })
  }

  function removePeriod(weekday, index) {
    const periods = [hours[weekday], ...hours[weekday].extras]
      .map(({ abre, fecha }) => ({ abre, fecha }))
      .filter((period, i) => i !== index)
    changeDay(weekday, { ...periods[0], extras: periods.slice(1) })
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
      setHours(saved.horarios)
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
          const periods = [day, ...day.extras]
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
                <div className="hours-form__periods">
                  {periods.map((period, index) => {
                    const id = `${weekday}-${index}`
                    const label = index === 0 ? name : `${name}, horário ${index + 1}`
                    const nextDay = closesNextDay(period, weekday)
                    return (
                      <div key={id}>
                        <div className="hours-form__times">
                          <label htmlFor={`abre-${id}`}>
                            das <span className="visually-hidden">({label}, abre)</span>
                          </label>
                          <input
                            id={`abre-${id}`}
                            type="time"
                            value={period.abre}
                            onChange={(event) =>
                              changePeriod(weekday, index, { abre: event.target.value })
                            }
                          />
                          <label htmlFor={`fecha-${id}`}>
                            às <span className="visually-hidden">({label}, fecha)</span>
                          </label>
                          <input
                            id={`fecha-${id}`}
                            type="time"
                            value={period.fecha}
                            onChange={(event) =>
                              changePeriod(weekday, index, { fecha: event.target.value })
                            }
                            aria-describedby={nextDay ? `madrugada-${id}` : undefined}
                          />
                          {periods.length > 1 && (
                            <button
                              type="button"
                              className="hours-form__remove"
                              aria-label={`Remover o horário ${index + 1} de ${name}`}
                              onClick={() => removePeriod(weekday, index)}
                            >
                              ×
                            </button>
                          )}
                        </div>
                        {nextDay && (
                          <p id={`madrugada-${id}`} className="hours-form__next">
                            fecha na madrugada de {nextDay}
                          </p>
                        )}
                      </div>
                    )
                  })}
                  {periods.length < MAX_PERIODS && (
                    <button
                      type="button"
                      className="link-button hours-form__add"
                      aria-label={`Adicionar outro horário em ${name}`}
                      onClick={() => addPeriod(weekday)}
                    >
                      + Outro horário
                    </button>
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
        Se a loja fecha e abre de novo no mesmo dia, toque em "+ Outro horário".
        Para fechar à meia-noite, use 00:00. Para fechar de madrugada, use um
        horário só: sexta das 14:00 às 02:00 fecha às 2h de sábado. As entregas
        agendadas seguem estes horários.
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
