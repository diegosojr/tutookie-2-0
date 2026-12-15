// Monta a planilha de pedidos no formato do Excel em português:
// colunas separadas por ";" e números com vírgula.
const STATUS_LABELS = {
  novo: 'Novo',
  confirmado: 'Confirmado',
  em_preparo: 'Em preparo',
  saiu_para_entrega: 'Saiu para entrega',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
}
const PAYMENT_LABELS = {
  pix: 'Pix',
  cartao: 'Cartão de crédito',
  dinheiro: 'Dinheiro',
}

const price = (value) => Number(value ?? 0).toFixed(2).replace('.', ',')

function dateTime(date) {
  if (!date) return ''
  return new Date(date)
    .toLocaleString('pt-BR', {
      timeZone: 'America/Fortaleza',
      dateStyle: 'short',
      timeStyle: 'short',
    })
    .replace(',', '')
}

function cell(value) {
  let text = String(value ?? '').replace(/\s+/g, ' ').trim()
  // Evita que um texto digitado pelo cliente seja executado como fórmula
  if (/^[=+\-@]/.test(text)) text = `'${text}`
  return /[;"]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

const COLUMNS = [
  ['Pedido', (o) => o.numero],
  ['Data do pedido', (o) => dateTime(o.createdAt)],
  ['Entrega agendada', (o) => dateTime(o.agendamento) || 'O quanto antes'],
  ['Status', (o) => STATUS_LABELS[o.status] ?? o.status],
  ['Cliente', (o) => o.cliente.nome],
  ['Telefone', (o) => o.cliente.telefone],
  [
    'Endereço',
    (o) => `${o.endereco.rua}, ${o.endereco.numero} ${o.endereco.complemento ?? ''}`,
  ],
  ['Bairro', (o) => o.endereco.bairro],
  ['Itens', (o) => o.itens.map((i) => `${i.quantidade}x ${i.nome}`).join(', ')],
  ['Pagamento', (o) => PAYMENT_LABELS[o.pagamento] ?? o.pagamento],
  ['Subtotal', (o) => price(o.subtotal)],
  ['Cupom', (o) => o.cupom?.codigo],
  ['Desconto', (o) => price(o.desconto)],
  ['Entrega', (o) => price(o.taxaEntrega)],
  ['Total', (o) => price(o.total)],
  ['Observação', (o) => o.observacao],
]

export function buildOrdersCsv(orders) {
  const rows = [
    COLUMNS.map(([title]) => title),
    ...orders.map((order) => COLUMNS.map(([, read]) => cell(read(order)))),
  ]
  // O "﻿" no começo faz o Excel reconhecer os acentos
  return `﻿${rows.map((row) => row.join(';')).join('\r\n')}\r\n`
}
