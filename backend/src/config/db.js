import mongoose from 'mongoose'

// Conecta ao MongoDB usando o endereço guardado no arquivo .env
export async function connectDB() {
  const uri = process.env.MONGODB_URI

  if (!uri) {
    throw new Error('A variável MONGODB_URI não foi definida no arquivo .env')
  }

  await mongoose.connect(uri, { dbName: 'tutookie' })
  console.log('MongoDB conectado (banco: tutookie)')
}