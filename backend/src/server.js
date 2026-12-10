import 'dotenv/config'
import app from './app.js'
import { connectDB } from './config/db.js'

const PORT = process.env.PORT || 3000

try {
  await connectDB()
  app.listen(PORT, () => {
    console.log(`API rodando em http://localhost:${PORT}`)
  })
} catch (error) {
  console.error('Falha ao iniciar a API:', error.message)
  process.exit(1)
}