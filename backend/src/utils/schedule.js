// Regras de agendamento: entrega em data e horário escolhidos pelo cliente.
// Horário de Campina Grande (UTC-3, sem horário de verão).
export const OPEN_MINUTES = 8 * 60 // 08:00
export const CLOSE_MINUTES = 22 * 60 // 22:00
export const SLOT_MINUTES = 30 // horários de 30 em 30 minutos
export const MAX_DAYS_AHEAD = 120

// "2026-12-24" + "14:30" vira um instante (Date). Devolve null se inválido.
export function parseSchedule(dateText, timeText) {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateText)
  const timeMatch = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeText)
  if (!dateMatch || !timeMatch) return null

  // Rejeita dias que não existem (ex.: 31/02)
  const [year, month, day] = dateMatch.slice(1).map(Number)
  const check = new Date(Date.UTC(year, month - 1, day))
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null
  }

  // Só horários de 08:00 a 22:00, de 30 em 30 minutos
  const minutes = Number(timeMatch[1]) * 60 + Number(timeMatch[2])
  if (minutes < OPEN_MINUTES || minutes > CLOSE_MINUTES) return null
  if ((minutes - OPEN_MINUTES) % SLOT_MINUTES !== 0) return null

  const date = new Date(`${dateText}T${timeText}:00-03:00`)
  return Number.isNaN(date.getTime()) ? null : date
}