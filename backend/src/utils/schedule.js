// Horário de funcionamento e agendamento de entregas.
// Horário de Campina Grande (UTC-3, sem horário de verão).
export const SLOT_MINUTES = 30 // horários de 30 em 30 minutos
export const MAX_DAYS_AHEAD = 120

const DAY_MINUTES = 24 * 60
const UTC_OFFSET_MS = 3 * 60 * 60 * 1000
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/

export const WEEKDAYS = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
]

// Padrão: todos os dias, das 08:00 às 22:00 (posição 0 = domingo)
export function defaultHours() {
  return WEEKDAYS.map(() => ({ aberto: true, abre: '08:00', fecha: '22:00' }))
}

function toMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

// Abertura e fechamento em minutos. Fechar às 00:00 = meia-noite (fim do dia).
export function dayRange(day) {
  if (!day?.aberto) return null
  return { open: toMinutes(day.abre), close: toMinutes(day.fecha) || DAY_MINUTES }
}

// Dia da semana, minutos e data (AAAA-MM-DD) no horário da loja
export function toLocal(date = new Date()) {
  const local = new Date(date.getTime() - UTC_OFFSET_MS)
  return {
    weekday: local.getUTCDay(),
    minutes: local.getUTCHours() * 60 + local.getUTCMinutes(),
    dateText: local.toISOString().slice(0, 10),
  }
}

export function isStoreOpen(store, date = new Date()) {
  if (store.fechadaTemporariamente) return false
  const { weekday, minutes } = toLocal(date)
  const range = dayRange(store.horarios[weekday])
  return Boolean(range) && minutes >= range.open && minutes < range.close
}

// Confere os 7 dias enviados pelo painel. Devolve { horarios } ou { error }.
export function parseHours(value) {
  if (!Array.isArray(value) || value.length !== 7) {
    return { error: 'Informe o horário dos 7 dias da semana.' }
  }

  const horarios = []
  for (const [index, day] of value.entries()) {
    const aberto = day?.aberto === true
    const abre = String(day?.abre ?? '')
    const fecha = String(day?.fecha ?? '')

    if (!TIME_PATTERN.test(abre) || !TIME_PATTERN.test(fecha)) {
      return { error: `Informe os horários de abrir e fechar: ${WEEKDAYS[index]}.` }
    }
    const range = dayRange({ aberto: true, abre, fecha })
    if (aberto && range.open >= range.close) {
      return {
        error: `O horário de fechar deve ser depois do de abrir: ${WEEKDAYS[index]}.`,
      }
    }
    horarios.push({ aberto, abre, fecha })
  }
  return { horarios }
}

// "2026-12-24" é um dia que existe? (rejeita 31/02, por exemplo)
export function isValidDate(dateText) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText)) return false
  const date = new Date(`${dateText}T00:00:00Z`)
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === dateText
  )
}

export const startOfDay = (dateText) => new Date(`${dateText}T00:00:00-03:00`)
export const endOfDay = (dateText) => new Date(`${dateText}T23:59:59.999-03:00`)

// "2026-12-24" + "14:30" vira um instante, respeitando o funcionamento do dia.
// Devolve { date } ou { field, error }.
export function parseSchedule(dateText, timeText, horarios) {
  if (!isValidDate(dateText)) {
    return { field: 'dataAgendamento', error: 'Escolha uma data válida.' }
  }
  if (!TIME_PATTERN.test(timeText)) {
    return { field: 'horaAgendamento', error: 'Escolha um horário válido.' }
  }

  const weekday = new Date(`${dateText}T00:00:00Z`).getUTCDay()
  const day = horarios[weekday]
  const range = dayRange(day)
  if (!range) {
    return {
      field: 'dataAgendamento',
      error: `A loja não abre nesse dia (${WEEKDAYS[weekday]}). Escolha outra data.`,
    }
  }

  const minutes = toMinutes(timeText)
  if (
    minutes < range.open ||
    minutes > range.close ||
    minutes % SLOT_MINUTES !== 0
  ) {
    return {
      field: 'horaAgendamento',
      error: `Nesse dia as entregas são das ${day.abre} às ${day.fecha}, de 30 em 30 minutos.`,
    }
  }

  return { date: new Date(`${dateText}T${timeText}:00-03:00`) }
}
