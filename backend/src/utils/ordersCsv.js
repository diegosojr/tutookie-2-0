// Monta a planilha de pedidos no formato do Excel em português:
// colunas separadas por ";" e números com vírgula.
const STATUS_LABELS = {
  novo: 'Novo',
  confirmado: 'Confirmado',
  em_preparo: 'Em preparo',
  saiu_para_entrega: 'Saiu para entrega / pronto para retirada',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
}
const PAYMENT_LABELS = {
  pix: 'Pix',
  cartao: 'Cartão',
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

function describeItem(item) {
  const choices = [
    ...(item.complementos ?? []).map((c) => `${c.grupo}: ${c.nome}`),
    ...(item.escolhas ?? []).map((c) => `${c.quantidade}x ${c.nome}`),
  ]
  const details = choices.length > 0 ? ` (${choices.join(', ')})` : ''
  return `${item.quantidade}x ${item.nome}${details}`
}

const COLUMNS = [
  ['Pedido', (o) => o.numero],
  ['Data do pedido', (o) => dateTime(o.createdAt)],
  ['Entrega agendada', (o) => dateTime(o.agendamento) || 'O quanto antes'],
  ['Status', (o) => STATUS_LABELS[o.status] ?? o.status],
  ['Cliente', (o) => o.cliente.nome],
  ['Telefone', (o) => o.cliente.telefone],
  ['Tipo', (o) => (o.tipoEntrega === 'retirada' ? 'Retirada no local' : 'Entrega')],
  [
    'Endereço',
    (o) =>
      o.tipoEntrega === 'retirada'
        ? ''
        : `${o.endereco.rua}, ${o.endereco.numero} ${o.endereco.complemento ?? ''}`,
  ],
  ['Referência', (o) => o.endereco?.referencia],
  ['Bairro', (o) => o.endereco?.bairro],
  ['Itens', (o) => o.itens.map(describeItem).join(', ')],
  ['Pagamento', (o) => PAYMENT_LABELS[o.pagamento] ?? o.pagamento],
  ['Pago', (o) => (o.pago ? 'Sim' : o.valorPago > 0 ? 'Em parte' : 'Não')],
  [
    'Falta receber',
    (o) => (o.pago || o.status === 'cancelado' ? '' : price(o.total - (o.valorPago ?? 0))),
  ],
  ['Troco para', (o) => (o.trocoPara ? price(o.trocoPara) : '')],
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
