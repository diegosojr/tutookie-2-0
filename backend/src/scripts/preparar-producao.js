// Cria o banco da loja publicada a partir do banco de testes.
// Copia o catálogo e as configurações; NÃO copia pedidos nem usuários.
// O banco de testes só é lido. Uso: npm run producao:preparar
import 'dotenv/config'
import crypto from 'node:crypto'
import fs from 'node:fs'
import readline from 'node:readline'
import { fileURLToPath } from 'node:url'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { connectDB, DEV_DB, PRODUCTION_DB } from '../config/db.js'
import Category from '../models/Category.js'
import Coupon from '../models/Coupon.js'
import Neighborhood from '../models/Neighborhood.js'
import Order from '../models/Order.js'
import Product from '../models/Product.js'
import Store from '../models/Store.js'
import StoreImages from '../models/StoreImages.js'
import User from '../models/User.js'

const SAMPLE_NAME = /\bExemplo\b/i // produtos criados pelo seed
const MIN_PASSWORD = 10
const HOST_ENV = fileURLToPath(new URL('../../.env.producao', import.meta.url))

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  historySize: 0, // a senha não volta com a seta para cima
})
const lines = rl[Symbol.asyncIterator]()

// Enquanto a senha é digitada, o terminal mostra só a pergunta
let secretQuestion = ''
const write = rl._writeToOutput.bind(rl)
rl._writeToOutput = (text) => {
  if (!secretQuestion) write(text)
  else if (text.startsWith(secretQuestion)) write(secretQuestion)
}

async function ask(question, { secret = false } = {}) {
  secretQuestion = secret ? question : ''
  rl.setPrompt(question)
  if (!rl.closed) rl.prompt() // fechado: as respostas vieram prontas de um arquivo
  const { value, done } = await lines.next()
  secretQuestion = ''
  if (secret) process.stdout.write('\n')
  if (done) throw new Error('Cancelado.')
  return secret ? value : value.trim()
}

// Arquivo com os segredos da loja publicada, para importar na Hostinger.
// O Git ignora esse arquivo.
function saveHostEnv() {
  if (fs.existsSync(HOST_ENV)) return
  const secret = crypto.randomBytes(48).toString('base64url')
  fs.writeFileSync(
    HOST_ENV,
    `MONGODB_URI=${process.env.MONGODB_URI}\nJWT_SECRET=${secret}\n`,
  )
}

async function askAdmin() {
  console.log('\nAgora a conta de administrador da loja publicada:')
  const nome = await ask('Seu nome: ')
  let email = ''
  while (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    email = (await ask('Seu e-mail (será o login): ')).toLowerCase()
  }
  for (;;) {
    const senha = await ask(
      `Crie uma senha com pelo menos ${MIN_PASSWORD} caracteres (não aparece ao digitar): `,
      { secret: true },
    )
    if (senha.length < MIN_PASSWORD || senha.length > 72) {
      console.log('Essa senha não tem o tamanho certo. Tente outra.')
      continue
    }
    if (senha === (await ask('Repita a senha: ', { secret: true }))) {
      return { nome: nome || 'Administrador', email, senha }
    }
    console.log('As senhas não são iguais. Tente de novo.')
  }
}

try {
  await connectDB(PRODUCTION_DB)
  if ((await User.countDocuments()) || (await Order.countDocuments())) {
    throw new Error('O banco da loja publicada já está em uso. Nada foi alterado.')
  }

  const source = mongoose.connection.getClient().db(DEV_DB)
  const read = (Model) => source.collection(Model.collection.name).find().toArray()

  const allProducts = await read(Product)
  const products = allProducts.filter((product) => !SAMPLE_NAME.test(product.nome))
  const kept = new Set(products.map((product) => String(product._id)))
  // Um combo não pode apontar para produtos de exemplo
  for (const { combo } of products) {
    if (combo) combo.produtos = combo.produtos.filter((id) => kept.has(String(id)))
  }
  const coupons = (await read(Coupon)).map((coupon) => ({ ...coupon, usos: 0 }))
  const copies = [
    [Category, await read(Category)],
    [Product, products],
    [Neighborhood, await read(Neighborhood)],
    [Coupon, coupons],
    [Store, await read(Store)],
    [StoreImages, await read(StoreImages)],
  ]

  console.log('\nVou copiar para a loja publicada:')
  console.log(`- ${copies[0][1].length} categorias`)
  console.log(`- ${products.length} produtos e combos:`)
  for (const product of products) console.log(`    ${product.nome}`)
  console.log(`- ${copies[2][1].length} bairros e ${coupons.length} cupons`)
  console.log('- dados da loja, horários e imagens')
  console.log(
    `Ficam de fora: ${allProducts.length - products.length} produtos de exemplo, todos os pedidos e usuários de teste.`,
  )
  if (!/^s(im)?$/i.test(await ask('\nPosso continuar? (s/n) '))) {
    throw new Error('Cancelado. Nada foi alterado.')
  }
  const admin = await askAdmin()

  for (const [Model, documents] of copies) {
    await Model.collection.deleteMany({}) // sobras de uma tentativa interrompida
    await Model.init()
    if (documents.length) await Model.collection.insertMany(documents)
  }
  await User.init()
  saveHostEnv()
  // Por último: é a existência do usuário que marca o banco como pronto
  await User.create({
    ...admin,
    senha: await bcrypt.hash(admin.senha, 10),
    perfil: 'admin',
  })
  console.log(`\nPronto! O banco "${PRODUCTION_DB}" foi criado. Entre no painel com ${admin.email}.`)
  console.log(`Configurações para importar na Hostinger: ${HOST_ENV}`)
} catch (error) {
  console.error(`\n${error.message}`)
  process.exitCode = 1
} finally {
  rl.close()
  await mongoose.disconnect()
}
