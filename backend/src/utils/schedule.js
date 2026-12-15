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

const pad = (value) => String(value).padStart(2, '0')
const toTime = (minutes) =>
  `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`

// Abertura e fechamento em minutos. Fechar às 00:00 = meia-noite. Fechar antes
// da hora de abrir = na madrugada seguinte: sexta das 14:00 às 02:00 termina no
// sábado, e o fechamento passa de 24 horas.
function toRange({ abre, fecha }) {
  const open = toMinutes(abre)
  const close = toMinutes(fecha) || DAY_MINUTES
  return { open, close: close <= open ? close + DAY_MINUTES : close }
}

// Todos os horários de um dia, em ordem. O dia tem um horário principal e pode
// ter outros em "extras" (das 09:00 às 12:00 e das 14:00 às 22:00).
function dayRanges(day) {
  if (!day?.aberto) return []
  return [day, ...(day.extras ?? [])]
    .map(toRange)
    .sort((a, b) => a.open - b.open)
}

// Períodos de funcionamento dentro de uma data, contando a madrugada que sobrou
// do dia anterior. Sábado pode ter 00:00–02:00 (da sexta) e 14:00–22:00.
function periodsOf(hours, weekday) {
  const before = dayRanges(hours[(weekday + 6) % 7])
    .filter(({ close }) => close > DAY_MINUTES)
    .map(({ close }) => ({ open: 0, close: close - DAY_MINUTES }))
  const own = dayRanges(hours[weekday]).map(({ open, close }) => ({
    open,
    close: Math.min(close, DAY_MINUTES),
  }))

  const periods = []
  for (const period of [...before, ...own]) {
    const last = periods.at(-1)
    // Um horário emendou no outro: vira um período só
    if (last && last.close >= period.open) {
      last.close = Math.max(last.close, period.close)
    } else periods.push(period)
  }
  return periods
}

// "das 00:00 às 02:00 e das 14:00 às 22:00"
const describePeriods = (periods) =>
  periods
    .map(({ open, close }) => `das ${toTime(open)} às ${toTime(close)}`)
    .join(' e ')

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
  return periodsOf(store.horarios, weekday).some(
    ({ open, close }) => minutes >= open && minutes < close,
  )
}

const MAX_EXTRAS = 2

// Confere os 7 dias enviados pelo painel. Devolve { horarios } ou { error }.
export function parseHours(value) {
  if (!Array.isArray(value) || value.length !== 7) {
    return { error: 'Informe o horário dos 7 dias da semana.' }
  }

  const horarios = []
  for (const [index, day] of value.entries()) {
    const aberto = day?.aberto === true
    const extras = day?.extras ?? []
    if (!Array.isArray(extras) || extras.length > MAX_EXTRAS) {
      return { error: `Cada dia pode ter até ${MAX_EXTRAS + 1} horários: ${WEEKDAYS[index]}.` }
    }
    const periods = [day, ...extras].map((period) => ({
      abre: String(period?.abre ?? ''),
      fecha: String(period?.fecha ?? ''),
    }))

    if (
      periods.some(
        ({ abre, fecha }) => !TIME_PATTERN.test(abre) || !TIME_PATTERN.test(fecha),
      )
    ) {
      return { error: `Informe os horários de abrir e fechar: ${WEEKDAYS[index]}.` }
    }
    // 00:00 às 00:00 é o dia inteiro; nos outros casos, iguais é engano
    if (
      aberto &&
      periods.some(({ abre, fecha }) => abre === fecha && abre !== '00:00')
    ) {
      return {
        error: `Os horários de abrir e fechar não podem ser iguais: ${WEEKDAYS[index]}.`,
      }
    }

    // Guarda em ordem: o primeiro do dia é o principal
    periods.sort((a, b) => toMinutes(a.abre) - toMinutes(b.abre))
    const ranges = periods.map(toRange)
    if (aberto && ranges.some((range, i) => i > 0 && range.open < ranges[i - 1].close)) {
      return {
        error: `Um horário começa antes de o outro terminar: ${WEEKDAYS[index]}.`,
      }
    }
    const [main, ...others] = periods
    horarios.push({ aberto, ...main, extras: others })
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
  const periods = periodsOf(horarios, weekday)
  if (periods.length === 0) {
    return {
      field: 'dataAgendamento',
      error: `A loja não abre nesse dia (${WEEKDAYS[weekday]}). Escolha outra data.`,
    }
  }

  const minutes = toMinutes(timeText)
  const inside = periods.some(({ open, close }) => minutes >= open && minutes <= close)
  if (!inside || minutes % SLOT_MINUTES !== 0) {
    return {
      field: 'horaAgendamento',
      error: `Nesse dia as entregas são ${describePeriods(periods)}, de 30 em 30 minutos.`,
    }
  }

  return { date: new Date(`${dateText}T${timeText}:00-03:00`) }
}
