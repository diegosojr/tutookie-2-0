// Horário de funcionamento e agendamento de entregas (de 30 em 30 minutos),
// sempre no horário de Campina Grande (UTC-3).
// O servidor confere tudo de novo com as mesmas regras.
export const TIME_ZONE = 'America/Fortaleza'
const DAY_MINUTES = 24 * 60
const SLOT_MINUTES = 30
export const MAX_DAYS_AHEAD = 120
const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

// Posição 0 = domingo (a mesma ordem usada pela API)
export const WEEKDAYS = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
]
// Ordem em que os dias aparecem na tela: de segunda a domingo
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]

const pad = (value) => String(value).padStart(2, '0')

function toMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

const toTime = (minutes) =>
  `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`

// Abertura e fechamento em minutos. Fechar às 00:00 = meia-noite. Fechar antes
// da hora de abrir = na madrugada seguinte: sexta das 14:00 às 02:00 termina no
// sábado, e o fechamento passa de 24 horas.
function dayRange(day) {
  if (!day?.aberto) return null
  const open = toMinutes(day.abre)
  const close = toMinutes(day.fecha) || DAY_MINUTES
  return { open, close: close <= open ? close + DAY_MINUTES : close }
}

// Períodos de funcionamento dentro de uma data, contando a madrugada que sobrou
// do dia anterior. Sábado pode ter 00:00–02:00 (da sexta) e 14:00–22:00.
function periodsOf(hours, weekday) {
  const before = dayRange(hours[(weekday + 6) % 7])
  const own = dayRange(hours[weekday])
  const periods = []
  if (before?.close > DAY_MINUTES) {
    periods.push({ open: 0, close: before.close - DAY_MINUTES })
  }
  if (own) {
    const close = Math.min(own.close, DAY_MINUTES)
    const last = periods[0]
    // A madrugada emendou com a abertura do dia: vira um período só
    if (last && last.close >= own.open) last.close = Math.max(last.close, close)
    else periods.push({ open: own.open, close })
  }
  return periods
}

// "das 00:00 às 02:00 e das 14:00 às 22:00"
const describePeriods = (periods) =>
  periods
    .map(({ open, close }) => `das ${toTime(open)} às ${toTime(close)}`)
    .join(' e ')

// Para o painel: em que dia a loja fecha, quando passa da meia-noite
export function closesNextDay(day, weekday) {
  if (!day.abre || !day.fecha || day.abre === day.fecha) return ''
  return dayRange(day)?.close > DAY_MINUTES
    ? WEEKDAYS[(weekday + 1) % 7].toLowerCase()
    : ''
}

// Data de um instante (AAAA-MM-DD) no horário da loja
export function toLocalDateString(instant) {
  return new Date(instant - 3 * HOUR).toISOString().slice(0, 10)
}

const weekdayOf = (dateText) => new Date(`${dateText}T00:00:00Z`).getUTCDay()

const slotToDate = (dateText, timeText) =>
  new Date(`${dateText}T${timeText}:00-03:00`)

// Diz se a loja está aberta agora e o texto para mostrar ao cliente.
export function getStoreStatus(store, now) {
  if (store.fechadaTemporariamente) {
    return { open: false, title: 'Loja fechada no momento', detail: '' }
  }

  const local = new Date(now - 3 * HOUR)
  const today = local.getUTCDay()
  const minutes = local.getUTCHours() * 60 + local.getUTCMinutes()
  const yesterday = (today + 6) % 7
  const isWithin = (range, at) => range && at >= range.open && at < range.close

  // De madrugada, pode ser o horário de ontem que ainda não terminou
  const current = isWithin(dayRange(store.horarios[today]), minutes)
    ? store.horarios[today]
    : isWithin(dayRange(store.horarios[yesterday]), minutes + DAY_MINUTES)
      ? store.horarios[yesterday]
      : null
  if (current) {
    const allDay = current.abre === current.fecha
    return {
      open: true,
      title: 'Loja aberta',
      detail: allDay ? '24 horas' : `até ${current.fecha}`,
    }
  }

  // Procura a próxima abertura, começando por hoje
  for (let offset = 0; offset <= 7; offset += 1) {
    const weekday = (today + offset) % 7
    const day = store.horarios[weekday]
    if (!day.aberto || (offset === 0 && minutes >= toMinutes(day.abre))) continue

    const when =
      offset === 0 ? 'hoje' : offset === 1 ? 'amanhã' : WEEKDAYS[weekday].toLowerCase()
    return { open: false, title: 'Loja fechada', detail: `abre ${when} às ${day.abre}` }
  }
  return { open: false, title: 'Loja fechada no momento', detail: '' }
}

// Horários livres em um dia, respeitando o funcionamento e a antecedência
export function availableSlots(dateText, leadHours, hours) {
  if (!dateText) return []
  const earliest = Date.now() + leadHours * HOUR
  const slots = []
  for (const { open, close } of periodsOf(hours, weekdayOf(dateText))) {
    const first = Math.ceil(open / SLOT_MINUTES) * SLOT_MINUTES
    for (let m = first; m <= close && m < DAY_MINUTES; m += SLOT_MINUTES) {
      const time = toTime(m)
      if (slotToDate(dateText, time).getTime() >= earliest) slots.push(time)
    }
  }
  return slots
}

// Primeira data que ainda tem algum horário livre
export function earliestDate(leadHours, hours) {
  const start = Date.now() + leadHours * HOUR
  for (let i = 0; i <= 8; i += 1) {
    const day = toLocalDateString(start + i * DAY)
    if (availableSlots(day, leadHours, hours).length > 0) return day
  }
  return toLocalDateString(start)
}

export function latestDate() {
  return toLocalDateString(Date.now() + MAX_DAYS_AHEAD * DAY)
}

// Explica o funcionamento no dia escolhido
export function describeDay(dateText, hours, hasSlots = true) {
  const weekday = weekdayOf(dateText)
  const periods = periodsOf(hours, weekday)
  if (periods.length > 0 && !hasSlots) {
    return 'Não há mais horários livres nesta data. Escolha outra.'
  }
  return periods.length > 0
    ? `${WEEKDAYS[weekday]}: horários ${describePeriods(periods)}.`
    : `${WEEKDAYS[weekday]}: a loja não abre. Escolha outra data.`
}

// "quinta-feira, 24/12/2026 às 14:30"
export function formatSchedule(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const day = date.toLocaleDateString('pt-BR', {
    timeZone: TIME_ZONE,
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
  const time = date.toLocaleTimeString('pt-BR', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
  })
  return `${day} às ${time}`
}

// 24 vira "1 dia"; 48 vira "2 dias"; 36 vira "36 horas"
export function formatLead(hours) {
  const value = Number(hours) || 0
  if (value > 0 && value % 24 === 0) {
    const days = value / 24
    return days === 1 ? '1 dia' : `${days} dias`
  }
  return value === 1 ? '1 hora' : `${value} horas`
}
