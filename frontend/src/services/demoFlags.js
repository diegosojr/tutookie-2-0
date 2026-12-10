
const DEMO_ERROR_KEY = 'tutookie:demo-error'
const DEMO_EMPTY_KEY = 'tutookie:demo-empty'

export function getDemoFlags() {
  return {
    error: localStorage.getItem(DEMO_ERROR_KEY) === 'true',
    empty: localStorage.getItem(DEMO_EMPTY_KEY) === 'true',
  }
}

export function setDemoFlag(name, value) {
  const key = name === 'error' ? DEMO_ERROR_KEY : DEMO_EMPTY_KEY
  localStorage.setItem(key, String(value))
}