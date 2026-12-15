// Som e impressora: cada aparelho guarda a sua escolha (o celular pode tocar
// sem imprimir, por exemplo).
const KEY = 'tutookie:aparelho'
const CHANGED = 'tutookie:aparelho-mudou'

const DEFAULTS = {
  som: true,
  imprimir: false, // este aparelho imprime os pedidos aceitos?
  largura: 58, // largura do papel, em milímetros
  letra: 'media',
  logomarca: 'cheia', // versão da logomarca no cupom, ou 'sem'
  protecao: 'normal', // faixa quase vazia no começo do cupom (ver receipt.js)
}

function read() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) }
  } catch {
    return DEFAULTS
  }
}

let current = read()

export const getDeviceSettings = () => current

export function saveDeviceSettings(changes) {
  current = { ...current, ...changes }
  localStorage.setItem(KEY, JSON.stringify(current))
  window.dispatchEvent(new Event(CHANGED))
}

// Avisa quando muda, aqui ou em outra aba deste navegador
export function subscribeDeviceSettings(onChange) {
  function handleStorage(event) {
    if (event.key !== KEY) return
    current = read()
    onChange()
  }
  window.addEventListener(CHANGED, onChange)
  window.addEventListener('storage', handleStorage)
  return () => {
    window.removeEventListener(CHANGED, onChange)
    window.removeEventListener('storage', handleStorage)
  }
}
