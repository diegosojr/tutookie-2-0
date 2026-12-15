// Arquivo que a hospedagem inicia. No computador, use "npm run dev" em backend/.
process.env.NODE_ENV ??= 'production'
process.env.MONGODB_DB ??= 'tutookie_producao'

for (const name of ['MONGODB_URI', 'JWT_SECRET']) {
  if (!process.env[name]) {
    console.error(`Defina a variável ${name} no painel da hospedagem.`)
    process.exit(1)
  }
}

import('./backend/src/server.js')
