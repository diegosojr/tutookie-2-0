
export const STATUS_LABELS = {
  novo: 'Novo',
  confirmado: 'Confirmado',
  em_preparo: 'Em preparo',
  saiu_para_entrega: 'Saiu para entrega',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
}

export const STATUS_OPTIONS = Object.entries(STATUS_LABELS).map(
  ([value, label]) => ({ value, label }),
)

export const statusLabel = (status) => STATUS_LABELS[status] ?? status

export function statusTagClass(status) {
  if (status === 'novo') return 'status-tag--new'
  if (status === 'entregue') return 'status-tag--yes'
  if (status === 'cancelado') return 'status-tag--no'
  return 'status-tag--info'
}

export function formatDateTime(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

export function formatPhone(value) {
  const digits = String(value ?? '').replace(/\D/g, '')
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  }
  return String(value ?? '')
}

// Link que abre o WhatsApp do cliente (telefone com DDD, sem o código do país)
export function whatsappToCustomer(phone, text = '') {
  const digits = String(phone ?? '').replace(/\D/g, '')
  const query = text ? `?text=${encodeURIComponent(text)}` : ''
  return `https://wa.me/55${digits}${query}`
}