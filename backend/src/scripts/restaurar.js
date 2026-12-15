// Recupera um backup em um banco NOVO, sem tocar no que está em uso.
// Uso: npm run restaurar -- "C:\caminho\tutookie-....json.gz" nome_do_banco_novo
// Depois, para a loja usar os dados recuperados, defina MONGODB_DB na Hostinger.
import 'dotenv/config'
import fs from 'node:fs/promises'
import { promisify } from 'node:util'
import { gunzip } from 'node:zlib'
import mongoose from 'mongoose'
import { connectDB } from '../config/db.js'

const [file, target = 'tutookie_restaurado'] = process.argv.slice(2)

try {
  if (!file) throw new Error('Informe o arquivo do backup.')
  const content = await promisify(gunzip)(await fs.readFile(file))
  const data = mongoose.mongo.BSON.EJSON.parse(content.toString(), { relaxed: false })

  await connectDB(target)
  const { db } = mongoose.connection
  if ((await db.listCollections().toArray()).length) {
    throw new Error(`O banco "${target}" já existe. Escolha outro nome.`)
  }
  for (const [name, documents] of Object.entries(data)) {
    if (documents.length) await db.collection(name).insertMany(documents)
    console.log(`${name}: ${documents.length}`)
  }
  console.log(`Backup recuperado no banco "${target}".`)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
