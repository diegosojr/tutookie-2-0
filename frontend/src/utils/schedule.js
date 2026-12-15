// Agendamento de entrega: horários de 08:00 a 22:00, de 30 em 30 minutos,
// sempre no horário de Campina Grande (UTC-3).
export const TIME_ZONE = 'America/Fortaleza'
const OPEN_MINUTES = 8 * 60
const CLOSE_MINUTES = 22 * 60
const SLOT_MINUTES = 30
export const MAX_DAYS_AHEAD = 120
const HOUR = 60 * 60 * 1000

const pad = (value) => String(value).padStart(2, '0')

// Lista de horários do dia: "08:00", "08:30", ... "22:00"
export function buildSlots() {
  const slots = []
  for (let m = OPEN_MINUTES; m <= CLOSE_MINUTES; m += SLOT_MINUTES) {
    slots.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`)
  }
  return slots
}

// Data de um instante (AAAA-MM-DD) no horário de Campina Grande
export function toLocalDateString(date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

function slotToDate(dateText, timeText) {
  return new Date(`${dateText}T${timeText}:00-03:00`)
}

// Horários ainda livres em um dia, respeitando a antecedência mínima
export function availableSlots(dateText, leadHours) {
  if (!dateText) return []
  const earliest = Date.now() + leadHours * HOUR
  return buildSlots().filter(
    (time) => slotToDate(dateText, time).getTime() >= earliest,
  )
}

// Primeira data que ainda tem algum horário livre
export function earliestDate(leadHours) {
  let moment = Date.now() + leadHours * HOUR
  for (let i = 0; i < 3; i += 1) {
    const day = toLocalDateString(new Date(moment))
    if (availableSlots(day, leadHours).length > 0) return day
    moment += 24 * HOUR
  }
  return toLocalDateString(new Date(moment))
}

export function latestDate() {
  return toLocalDateString(new Date(Date.now() + MAX_DAYS_AHEAD * 24 * HOUR))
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