// Salva uma cópia completa do banco da loja publicada neste computador.
// Uso: npm run backup. Só lê o banco.
import 'dotenv/config'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'
import mongoose from 'mongoose'
import { connectDB, PRODUCTION_DB } from '../config/db.js'

const KEEP = 30 // quantas cópias guardar
const FILE_PATTERN = /^tutookie-\d{4}-\d{2}-\d{2}-\d{6}\.json\.gz$/
const folder =
  process.env.BACKUP_DIR || path.join(os.homedir(), 'Documents', 'Backup Tutookie')
const { EJSON } = mongoose.mongo.BSON

let result
try {
  await fs.mkdir(folder, { recursive: true })
  await connectDB(PRODUCTION_DB)

  const data = {}
  const counts = []
  for (const { name } of await mongoose.connection.db.listCollections().toArray()) {
    data[name] = await mongoose.connection.db.collection(name).find().toArray()
    counts.push(`${name}: ${data[name].length}`)
  }
  if (!data.users?.length) throw new Error('O banco da loja publicada está vazio.')

  // Hora de Brasília no nome: tutookie-2026-12-31-120000.json.gz
  const [day, time] = new Date()
    .toLocaleString('sv-SE', { timeZone: 'America/Fortaleza' })
    .split(' ')
  const file = path.join(folder, `tutookie-${day}-${time.replace(/:/g, '')}.json.gz`)
  const content = await promisify(gzip)(EJSON.stringify(data, { relaxed: false }))
  // Grava com outro nome e só depois renomeia: nunca fica um arquivo pela metade
  await fs.writeFile(`${file}.parcial`, content)
  await fs.rename(`${file}.parcial`, file)

  const old = (await fs.readdir(folder)).filter((name) => FILE_PATTERN.test(name)).sort()
  for (const name of old.slice(0, -KEEP)) await fs.rm(path.join(folder, name))

  result = `Backup feito em ${day} às ${time}: ${file}\n${counts.join('\n')}`
  console.log(result)
} catch (error) {
  result = `FALHOU em ${new Date().toLocaleString('pt-BR')}: ${error.message}`
  console.error(result)
  process.exitCode = 1
} finally {
  await fs.writeFile(path.join(folder, 'ultimo-backup.txt'), `${result}\n`).catch(() => {})
  await mongoose.disconnect()
}
