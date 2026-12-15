import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import swaggerUi from 'swagger-ui-express'
import swaggerSpec from './docs/spec.js'
import authRoutes from './routes/authRoutes.js'
import categoryRoutes from './routes/categoryRoutes.js'
import productRoutes from './routes/productRoutes.js'
import neighborhoodRoutes from './routes/neighborhoodRoutes.js'
import orderRoutes from './routes/orderRoutes.js'
import couponRoutes from './routes/couponRoutes.js'
import storeRoutes from './routes/storeRoutes.js'
import errorHandler from './middlewares/errorHandler.js'

const app = express()

// Na hospedagem, quantos servidores ficam na frente da API. Sem isso, o limite
// de tentativas de login não enxerga o endereço verdadeiro de cada visitante.
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY))

// Permite que o frontend (outra porta) chame esta API
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }))

// Permite receber dados em JSON (limite maior por causa das imagens dos produtos)
app.use(express.json({ limit: '5mb' }))

// Documentação da API (Swagger)
app.get('/', (req, res) => res.redirect('/docs'))
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec))

// Rota de teste: mostra se a API e o banco estão funcionando
app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1
  res.json({
    status: 'ok',
    database: connected ? 'conectado' : 'desconectado',
  })
})

// Rotas da API
app.use('/api/auth', authRoutes)
app.use('/api/categorias', categoryRoutes)
app.use('/api/produtos', productRoutes)
app.use('/api/bairros', neighborhoodRoutes)
app.use('/api/pedidos', orderRoutes)
app.use('/api/cupons', couponRoutes)
app.use('/api/loja', storeRoutes)

// Qualquer rota que não existe cai aqui (erro 404)
app.use((req, res) => {
  res.status(404).json({ message: 'Rota não encontrada.' })
})

// Qualquer erro cai aqui e vira uma resposta organizada
app.use(errorHandler)

export default app