import mongoose from 'mongoose'

// Banco dos testes (no computador) e banco da loja publicada, no mesmo cluster
export const DEV_DB = 'tutookie'
export const PRODUCTION_DB = 'tutookie_producao'

// Conecta ao MongoDB usando o endereço guardado no arquivo .env.
// MONGODB_DB escolhe o banco; sem ela, usa o de testes.
export async function connectDB(dbName = process.env.MONGODB_DB || DEV_DB) {
  const uri = process.env.MONGODB_URI

  if (!uri) {
    throw new Error('A variável MONGODB_URI não foi definida no arquivo .env')
  }

  await mongoose.connect(uri, { dbName })
  console.log(`MongoDB conectado (banco: ${dbName})`)
}
