import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import compression from 'compression'
import express from 'express'

const DIST = fileURLToPath(new URL('../../frontend/dist', import.meta.url))

// Só na loja publicada: a própria API entrega as páginas do site.
export function setupSite(app) {
  // A hospedagem recebe a visita e repassa para cá: com isto, req.ip é o
  // endereço do visitante, e não o da hospedagem.
  app.set('trust proxy', 1)

  app.use((req, res, next) => {
    // Um endereço só: carrinho e login ficam guardados por endereço
    if (req.hostname?.startsWith('www.')) {
      return res.redirect(301, `https://${req.hostname.slice(4)}${req.originalUrl}`)
    }
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    })
    // Dados de pedidos e da loja não podem ficar guardados no caminho
    if (req.path.startsWith('/api')) res.set('Cache-Control', 'private, no-cache')
    next()
  })
  app.use(compression())
}

export function servePages(app) {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    throw new Error('O site não foi montado. Rode "npm run build" na pasta principal.')
  }

  // Os arquivos de /assets mudam de nome a cada versão: podem ficar guardados
  app.use(
    '/assets',
    express.static(path.join(DIST, 'assets'), { immutable: true, maxAge: '1y' }),
  )
  app.use(express.static(DIST, { index: false, maxAge: '1h' }))

  // As páginas são montadas no navegador: todo endereço abre o index.html
  app.get(/^\/(?!api(\/|$)|assets\/)/, (req, res) => {
    res.set('Cache-Control', 'no-cache')
    res.sendFile('index.html', { root: DIST, cacheControl: false })
  })
}
