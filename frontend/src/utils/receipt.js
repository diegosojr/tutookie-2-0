import { describeComplements } from './complements.js'
import { formatPrice } from './format.js'
import { formatDateTime, formatPhone, isPickup, paidLabel } from './orders.js'
import { describeChange, paymentLabel } from './whatsapp.js'
import { TIME_ZONE } from './schedule.js'

// Área usada em cada papel, em milímetros. As impressoras não alcançam as
// bordas (na de 58 mm, imprimem 48 mm), e a posição varia um pouco entre os
// modelos: a folga evita cortar o texto.
const AREA = {
  58: { left: 5.5, width: 45 },
  80: { left: 5, width: 70 },
}
// Algumas impressoras portáteis se perdem nos primeiros dados e imprimem
// símbolos no lugar do desenho. A proteção é uma faixa quase vazia no começo:
// um pontinho a cada 3 mm (24 pontos, a altura de cada linha de impressão)
// obriga o Windows a enviar a faixa inteira, e nada importante se perde nela.
const PROTECTION_LINES = { desligada: 0, normal: 5, reforcada: 10 }

function protectionStrip(protecao) {
  const lines = PROTECTION_LINES[protecao]
  if (!lines) return ''
  const dots = Array.from({ length: lines }, (_, i) => `M0 ${i * 24}h2v2h-2z`)
  return `<svg class="protection" viewBox="0 0 2 ${lines * 24}" style="height:${lines * 3}mm" shape-rendering="crispEdges"><path d="${dots.join('')}"/></svg>`
}

const FONT_SIZES = { minima: 9.5, pequena: 11, media: 12.5, grande: 14.5 }

// Textos digitados pelo cliente nunca viram código na página do cupom
const escapeHtml = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (char) => `&#${char.charCodeAt(0)};`,
  )

const row = (label, value, className = '') =>
  `<div class="row ${className}"><span>${escapeHtml(label)}</span><span>${escapeHtml(value)}</span></div>`

const line = (text, className = '') =>
  `<p class="${className}">${escapeHtml(text)}</p>`

// "24/12/2026 às 14:30"
function formatDelivery(iso) {
  const [day, time] = new Date(iso)
    .toLocaleString('pt-BR', {
      timeZone: TIME_ZONE,
      dateStyle: 'short',
      timeStyle: 'short',
    })
    .split(/,?\s+/)
  const [d, m] = day.split('/')
  return `${d}/${m} às ${time}`
}

function addressBlock(order) {
  if (isPickup(order)) return '<h2>RETIRAR NO LOCAL</h2>'
  const { rua, numero, complemento, bairro, referencia } = order.endereco
  const street = [rua, numero].filter(Boolean).join(', ')
  return [
    '<h2>ENTREGA</h2>',
    line(street || 'Endereço não informado', 'strong'),
    complemento && line(`Compl.: ${complemento}`),
    bairro && line(`Bairro: ${bairro}`, 'strong'),
    referencia && line(`Ref.: ${referencia}`),
  ]
    .filter(Boolean)
    .join('')
}

function itemBlock(item) {
  const choices = [
    ...describeComplements(item.complementos),
    ...(item.escolhas ?? []).map((choice) => `${choice.quantidade}x ${choice.nome}`),
  ]
    .map((text) => line(`- ${text}`, 'choice'))
    .join('')
  return row(`${item.quantidade} ${item.nome}`, formatPrice(item.subtotal), 'item') + choices
}

// Página completa do cupom. "logo" é o desenho feito por prepareLogo ou vazio.
export function buildReceipt(order, { logo, ...settings }) {
  const total = order.itens.reduce((sum, item) => sum + item.quantidade, 0)
  const customerOrders = order.pedidosDoCliente
  const change = describeChange(order)

  const body = [
    logo,
    `<h1>Pedido Nº ${Number(order.numero)}</h1>`,
    line(formatDateTime(order.criadoEm), 'center'),
    order.agendamento &&
      `<div class="box">AGENDADO PARA<br>${escapeHtml(formatDelivery(order.agendamento))}</div>`,
    '<hr>',
    line(`Cliente: ${order.cliente.nome}`, 'strong'),
    order.cliente.telefone && line(`Tel.: ${formatPhone(order.cliente.telefone)}`),
    customerOrders > 0 &&
      line(`${customerOrders} ${customerOrders === 1 ? 'pedido' : 'pedidos'} na loja`),
    '<hr>',
    addressBlock(order),
    '<hr>',
    '<h2>ITENS DO PEDIDO</h2>',
    ...order.itens.map(itemBlock),
    '<hr>',
    row('Quantidade de itens', total),
    row('Subtotal', formatPrice(order.subtotal)),
    order.desconto > 0 &&
      row(`Desconto${order.cupom ? ` (${order.cupom.codigo})` : ''}`, `-${formatPrice(order.desconto)}`),
    !isPickup(order) &&
      row('Entrega', order.taxaEntrega > 0 ? formatPrice(order.taxaEntrega) : 'Grátis'),
    row('TOTAL', formatPrice(order.total), 'total'),
    '<hr>',
    '<h2>PAGAMENTO</h2>',
    line(paymentLabel(order.pagamento), 'center strong'),
    `<div class="box">${escapeHtml(paidLabel(order).toUpperCase())}</div>`,
    order.valorPago > 0 && line(`Já pagou ${formatPrice(order.valorPago)}`, 'center'),
    change && line(change, 'center'),
    order.observacao && `<hr><h2>OBSERVAÇÃO</h2>${line(order.observacao)}`,
  ]
    .filter(Boolean)
    .join('')

  return buildPage(`Pedido ${Number(order.numero)}`, body, settings)
}

// Teste com as versões da logomarca: [{ label, logo }]
export function buildLogoTest(samples, settings) {
  const body = samples
    .map(
      ({ label, logo }, index) =>
        `${line(`${index + 1} - ${label}`, 'strong')}${logo || line('Sem imagem')}<hr>`,
    )
    .join('')
  return buildPage(
    'Teste da logomarca',
    `<h2>TESTE DA LOGOMARCA</h2><hr>${body}${line('Fim do teste', 'center')}`,
    settings,
  )
}

// A página não informa o tamanho do papel: se informasse, o Chrome colocaria o
// cupom no meio da folha da impressora, com papel em branco antes do começo.
function buildPage(title, body, { largura, letra, protecao }) {
  const { left, width } = AREA[largura]
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<title>${escapeHtml(title)}</title><style>
@page{margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{width:${width}mm;margin:0 0 0 ${left}mm;padding:0 0 3mm;background:#fff;color:#000;
font:500 ${FONT_SIZES[letra]}px/1.3 Arial,Helvetica,sans-serif;overflow-wrap:anywhere}
h1{font-size:1.75em;text-align:center}
h2{margin-bottom:.2em;font-size:1em;text-align:center}
hr{margin:.5em 0;border:0;border-top:1px dashed #000}
.logo{display:block;margin:0 auto 1mm}
.protection{display:block;width:.25mm;margin:0 auto}
.center{text-align:center}.strong{font-weight:700}
.row,.box,.logo,p,h1,h2{break-inside:avoid}
.row{display:flex;justify-content:space-between;gap:2mm}
.row span:last-child{flex-shrink:0;white-space:nowrap}
.item{margin-top:.3em;font-weight:700}.choice{padding-left:3mm}
.total{margin-top:.2em;font-size:min(1.5em,${width * 0.4}px);font-weight:700;white-space:nowrap}
.box{margin:.4em 0;padding:.25em;border:2px solid #000;font-size:1.15em;font-weight:700;text-align:center}
</style></head><body>${protectionStrip(protecao)}${body}</body></html>`
}

// Pedido inventado, para o teste e para a prévia da tela Impressora
export const SAMPLE_ORDER = {
  numero: 123,
  criadoEm: '2026-12-15T17:28:00.000Z',
  agendamento: '2026-12-16T13:00:00.000Z',
  cliente: { nome: 'Cliente de Teste', telefone: '83999990000' },
  pedidosDoCliente: 3,
  tipoEntrega: 'entrega',
  endereco: {
    rua: 'Rua do Exemplo',
    numero: '100',
    complemento: 'Apto 2',
    bairro: 'Centro',
    referencia: 'Ao lado da padaria',
  },
  itens: [
    {
      nome: 'Cookie de exemplo',
      quantidade: 4,
      subtotal: 56,
      complementos: [
        { grupo: 'Tamanho', nome: '250 g', tipo: 'tamanho', preco: 14 },
      ],
    },
    {
      nome: 'Combo de exemplo',
      quantidade: 1,
      subtotal: 50,
      escolhas: [
        { nome: 'Sabor A', quantidade: 2 },
        { nome: 'Sabor B', quantidade: 3 },
      ],
    },
  ],
  subtotal: 106,
  desconto: 0,
  taxaEntrega: 7,
  total: 113,
  pagamento: 'dinheiro',
  trocoPara: 150,
  pago: false,
  observacao: 'Impressão de teste',
}
