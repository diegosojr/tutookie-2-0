import { getDeviceSettings } from './deviceSettings.js'
import { buildLogoTest, buildReceipt } from './receipt.js'

const DOTS_PER_MM = 8 // resolução das impressoras térmicas (203 dpi)
const LOGO_MM = { 58: 36, 80: 50 } // largura da logomarca em cada papel
const SMALL_LOGO_MM = 20
const LOGO_MAX_HEIGHT_MM = 30
const LOGO_TIMEOUT_MS = 5000

// Versões da logomarca no cupom. As mais leves gastam menos bateria e cabeçote.
export const LOGO_STYLES = [
  { value: 'cheia', label: 'Cheia' },
  { value: 'pequena', label: 'Pequena' },
  { value: 'contorno', label: 'Contorno' },
  { value: 'pontilhada', label: 'Pontilhada' },
]

// Aplica o estilo: recebe e devolve uma função que diz se o ponto é impresso
function applyStyle(ink, style) {
  if (style !== 'contorno' && style !== 'pontilhada') return ink
  const thickness = style === 'contorno' ? 2 : 1
  const isEdge = (x, y) =>
    !ink(x - thickness, y) ||
    !ink(x + thickness, y) ||
    !ink(x, y - thickness) ||
    !ink(x, y + thickness)
  const isDot = (x, y) => style === 'pontilhada' && x % 4 < 2 && y % 4 < 2
  return (x, y) => ink(x, y) && (isEdge(x, y) || isDot(x, y))
}

// Não usa image.decode(): com a janela minimizada, o Chrome pode nunca
// responder, e o cupom ficaria travado. Há também um tempo máximo de espera.
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = src
    setTimeout(reject, LOGO_TIMEOUT_MS)
  })
}

function createCanvas(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  context.fillStyle = '#fff'
  context.fillRect(0, 0, width, height)
  context.imageSmoothingQuality = 'high'
  return { canvas, context }
}

// Quanto cada ponto é claro, de 0 (preto) a 255 (branco)
function readLight(context, width, height) {
  const { data } = context.getImageData(0, 0, width, height)
  return Uint8Array.from({ length: width * height }, (_, i) =>
    Math.round(0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]),
  )
}

// Separa o desenho do fundo: devolve a regra que diz se um ponto é impresso
function findInkRule(light, width) {
  const histogram = new Array(256).fill(0)
  for (const value of light) histogram[value] += 1

  // Método de Otsu: o corte que melhor divide a imagem em claro e escuro
  const sum = histogram.reduce((total, count, value) => total + count * value, 0)
  let [cut, best, darkCount, darkSum] = [127, 0, 0, 0]
  for (let value = 0; value < 255; value += 1) {
    darkCount += histogram[value]
    darkSum += histogram[value] * value
    const lightCount = light.length - darkCount
    if (!darkCount || !lightCount) continue
    const distance = darkSum / darkCount - (sum - darkSum) / lightCount
    const score = darkCount * lightCount * distance * distance
    if (score > best) [best, cut] = [score, value]
  }

  // Fundo escuro com desenho claro: imprime o desenho, e não o fundo
  const corners = [0, width - 1, light.length - width, light.length - 1]
  const darkBackground = corners.filter((i) => light[i] <= cut).length > 2
  return (value) => value <= cut !== darkBackground
}

// Transforma a logomarca em um desenho feito de retângulos pretos. Algumas
// impressoras térmicas não imprimem imagens, mas imprimem linhas e caixas.
// Se a imagem falhar, o cupom sai sem logo.
export async function prepareLogo(src, paperWidth, style) {
  if (style === 'sem') return ''
  try {
    const image = await loadImage(src)
    const scale = Math.min(1, 800 / Math.max(image.naturalWidth, image.naturalHeight))
    const width = Math.round(image.naturalWidth * scale)
    const height = Math.round(image.naturalHeight * scale)
    const source = createCanvas(width, height)
    source.context.drawImage(image, 0, 0, width, height)

    // Tira as margens vazias em volta do desenho
    const light = readLight(source.context, width, height)
    const isInk = findInkRule(light, width)
    let [left, top, right, bottom] = [width, height, -1, -1]
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (!isInk(light[y * width + x])) continue
        left = Math.min(left, x)
        right = Math.max(right, x)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
      }
    }
    if (right < 0) return ''

    // Reduz para o tamanho final: cada ponto da imagem é um ponto impresso
    const [cropWidth, cropHeight] = [right - left + 1, bottom - top + 1]
    const ratio = Math.min(
      ((style === 'pequena' ? SMALL_LOGO_MM : LOGO_MM[paperWidth]) * DOTS_PER_MM) /
        cropWidth,
      (LOGO_MAX_HEIGHT_MM * DOTS_PER_MM) / cropHeight,
    )
    const columns = Math.max(1, Math.round(cropWidth * ratio))
    const rows = Math.max(1, Math.round(cropHeight * ratio))
    const final = createCanvas(columns, rows)
    final.context.drawImage(
      source.canvas, left, top, cropWidth, cropHeight, 0, 0, columns, rows,
    )
    const finalLight = readLight(final.context, columns, rows)
    const ink = applyStyle(
      (x, y) =>
        x >= 0 &&
        y >= 0 &&
        x < columns &&
        y < rows &&
        isInk(finalLight[y * columns + x]),
      style,
    )

    // Junta pontos vizinhos em retângulos
    const shapes = []
    let open = new Map()
    for (let y = 0; y <= rows; y += 1) {
      const current = new Map()
      for (let x = 0; y < rows && x < columns; x += 1) {
        if (!ink(x, y)) continue
        const start = x
        while (x < columns && ink(x, y)) x += 1
        const key = `${start},${x - start}`
        current.set(key, open.get(key) ?? y)
      }
      for (const [key, startY] of open) {
        if (current.get(key) === startY) continue
        const [x, size] = key.split(',')
        shapes.push(`M${x} ${startY}h${size}v${y - startY}h-${size}z`)
      }
      open = current
    }
    return `<svg class="logo" viewBox="0 0 ${columns} ${rows}" style="width:${columns / DOTS_PER_MM}mm;height:${rows / DOTS_PER_MM}mm" shape-rendering="crispEdges"><path d="${shapes.join('')}"/></svg>`
  } catch {
    return ''
  }
}

// "build" recebe as opções do aparelho e devolve a página a imprimir
async function print(build) {
  const settings = getDeviceSettings()
  const html = await build(settings)

  // O cupom é montado em um quadro invisível, separado da página do painel
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.tabIndex = -1
  frame.style.cssText = `position:fixed;right:0;bottom:0;width:${settings.largura}mm;height:1px;border:0;opacity:0;pointer-events:none`
  const loaded = new Promise((resolve) => {
    frame.addEventListener('load', resolve, { once: true })
  })
  frame.srcdoc = html
  document.body.append(frame)

  try {
    await loaded
    const finished = new Promise((resolve) => {
      frame.contentWindow.addEventListener('afterprint', resolve, { once: true })
      setTimeout(resolve, 5000)
    })
    frame.contentWindow.print()
    await finished
  } finally {
    // Dá tempo de o navegador terminar de enviar para a impressora
    setTimeout(() => frame.remove(), 2000)
  }
}

// Um cupom por vez, na ordem em que foram pedidos
let queue = Promise.resolve()

function enqueue(build) {
  const job = queue.then(() => print(build))
  queue = job.catch(() => {})
  return job
}

export function printOrder(order, logoSrc) {
  return enqueue(async (settings) => {
    const logo = await prepareLogo(logoSrc, settings.largura, settings.logomarca)
    return buildReceipt(order, { ...settings, logo })
  })
}

// Imprime todas as versões da logomarca, numeradas, para escolher a melhor
export function printLogoTest(logoSrc) {
  return enqueue(async (settings) => {
    const samples = await Promise.all(
      LOGO_STYLES.map(async ({ value, label }) => ({
        label,
        logo: await prepareLogo(logoSrc, settings.largura, value),
      })),
    )
    return buildLogoTest(samples, settings)
  })
}
