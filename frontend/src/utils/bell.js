// Campainha de pedido novo, gerada pelo próprio navegador (sem arquivo de som).
let context = null

function getContext() {
  context ??= new AudioContext()
  return context
}

// Os navegadores só liberam som depois de um clique na página.
// Devolve true se o som está liberado.
export async function unlockBell() {
  const audio = getContext()
  // Sem clique, resume() pode nunca responder: não espera por ele para sempre
  if (audio.state !== 'running') {
    await Promise.race([
      audio.resume().catch(() => {}),
      new Promise((resolve) => setTimeout(resolve, 300)),
    ])
  }
  return audio.state === 'running'
}

function playNote(audio, frequency, start, duration) {
  const oscillator = audio.createOscillator()
  const volume = audio.createGain()
  oscillator.type = 'triangle'
  oscillator.frequency.value = frequency
  volume.gain.setValueAtTime(0.0001, start)
  volume.gain.exponentialRampToValueAtTime(0.9, start + 0.02)
  volume.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(volume).connect(audio.destination)
  oscillator.start(start)
  oscillator.stop(start + duration)
}

// Toca "din-don" duas vezes. Devolve false se o navegador bloqueou o som.
export async function ringBell() {
  if (!(await unlockBell())) return false
  const audio = getContext()
  const now = audio.currentTime
  for (const offset of [0, 0.9]) {
    playNote(audio, 988, now + offset, 0.45)
    playNote(audio, 740, now + offset + 0.3, 0.6)
  }
  return true
}
