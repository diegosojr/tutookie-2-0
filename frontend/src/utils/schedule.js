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

// Abertura e fechamento em minutos. Fechar às 00:00 = meia-noite (fim do dia).
function dayRange(day) {
  if (!day?.aberto) return null
  return { open: toMinutes(day.abre), close: toMinutes(day.fecha) || DAY_MINUTES }
}

// Data de um instante (AAAA-MM-DD) no horário da loja
export function toLocalDateString(instant) {
  return new Date(instant - 3 * HOUR).toISOString().slice(0, 10)
}

const weekdayOf = (dateText) => new Date(`${dateText}T00:00:00Z`).getUTCDay()

const slotToDate = (dateText, timeText) =>
  new Date(`${dateText}T${timeText}:00-03:00`)

// "22:00" ou "meia-noite"
const formatClosing = (time) => (time === '00:00' ? 'meia-noite' : time)

// Diz se a loja está aberta agora e o texto para mostrar ao cliente.
export function getStoreStatus(store, now) {
  if (store.fechadaTemporariamente) {
    return { open: false, title: 'Loja fechada no momento', detail: '' }
  }

  const local = new Date(now - 3 * HOUR)
  const today = local.getUTCDay()
  const minutes = local.getUTCHours() * 60 + local.getUTCMinutes()
  const range = dayRange(store.horarios[today])

  if (range && minutes >= range.open && minutes < range.close) {
    return {
      open: true,
      title: 'Loja aberta',
      detail: `até ${formatClosing(store.horarios[today].fecha)}`,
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
  const range = dayRange(hours[weekdayOf(dateText)])
  if (!range) return []

  const earliest = Date.now() + leadHours * HOUR
  const slots = []
  const first = Math.ceil(range.open / SLOT_MINUTES) * SLOT_MINUTES
  for (let m = first; m <= range.close && m < DAY_MINUTES; m += SLOT_MINUTES) {
    const time = `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
    if (slotToDate(dateText, time).getTime() >= earliest) slots.push(time)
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
export function describeDay(dateText, hours) {
  const weekday = weekdayOf(dateText)
  const day = hours[weekday]
  return day.aberto
    ? `${WEEKDAYS[weekday]}: entregas das ${day.abre} à${day.fecha === '00:00' ? '' : 's'} ${formatClosing(day.fecha)}.`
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
