import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import swaggerUi from 'swagger-ui-express'
import swaggerSpec from './docs/swagger.js'
import authRoutes from './routes/authRoutes.js'
import categoryRoutes from './routes/categoryRoutes.js'
import productRoutes from './routes/productRoutes.js'
import errorHandler from './middlewares/errorHandler.js'

const app = express()

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }))

app.use(express.json({ limit: '5mb' }))

app.get('/', (req, res) => res.redirect('/docs'))
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec))

app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1
  res.json({
    status: 'ok',
    database: connected ? 'conectado' : 'desconectado',
  })
})

app.use('/api/auth', authRoutes)
app.use('/api/categorias', categoryRoutes)
app.use('/api/produtos', productRoutes)

// Qualquer rota que não existe cai aqui (erro 404)
app.use((req, res) => {
  res.status(404).json({ message: 'Rota não encontrada.' })
})

// Qualquer erro cai aqui e vira uma resposta organizada
app.use(errorHandler)

export default app