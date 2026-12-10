import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'

const app = express()

// Permite que o frontend (outra porta) chame esta API
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }))

// Permite receber dados em JSON (limite maior por causa das imagens dos produtos)
app.use(express.json({ limit: '5mb' }))

// Rota de teste: mostra se a API e o banco estão funcionando
app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1
  res.json({
    status: 'ok',
    database: connected ? 'conectado' : 'desconectado',
  })
})

// Qualquer rota que não existe cai aqui (erro 404)
app.use((req, res) => {
  res.status(404).json({ message: 'Rota não encontrada.' })
})

// Qualquer erro não tratado cai aqui
app.use((err, req, res, next) => {
  const status = err.status || 500
  if (status === 500) console.error(err)
  res.status(status).json({
    message: status === 500 ? 'Erro interno do servidor.' : err.message,
  })
})

export default app