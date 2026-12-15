import 'dotenv/config'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { connectDB, DEV_DB } from './config/db.js'
import Category from './models/Category.js'
import Product from './models/Product.js'
import User from './models/User.js'



const categories = [
  { slug: 'cookies-premium', nome: 'Cookies Premium', descricao: 'Cookies recheados com sabores especiais.' },
  { slug: 'cookie-tradicional', nome: 'Cookie Tradicional', descricao: 'Os clássicos, com massa macia e muitas gotas de chocolate.' },
  { slug: 'mini-torta-cookie', nome: 'Mini Torta Cookie', descricao: 'Mini tortas com base de cookie.' },
  { slug: 'potinho-da-felicidade', nome: 'Potinho da Felicidade', descricao: 'Sobremesas de colher com cookie.' },
  { slug: 'combos-tutookie', nome: 'Combos Tutookie', descricao: 'Combinações para presentear ou dividir.' },
]

const products = [
  { nome: 'Cookie Exemplo 1', descricao: 'Produto de exemplo para testar a listagem do catálogo.', preco: 14, precoPromocional: null, categoriaSlug: 'cookies-premium', etiqueta: 'Mais pedido', disponivel: true },
  { nome: 'Cookie Exemplo 2', descricao: 'Produto de exemplo para testar a listagem do catálogo.', preco: 16, precoPromocional: 13.5, categoriaSlug: 'cookies-premium', etiqueta: 'Novidade', disponivel: true },
  { nome: 'Cookie Exemplo 3', descricao: 'Produto de exemplo para testar a listagem do catálogo.', preco: 14, precoPromocional: null, categoriaSlug: 'cookies-premium', etiqueta: 'Destaque', disponivel: true },
  { nome: 'Cookie Exemplo 4', descricao: 'Produto de exemplo para testar a listagem do catálogo.', preco: 15, precoPromocional: null, categoriaSlug: 'cookies-premium', etiqueta: '', disponivel: false },
  { nome: 'Cookie Tradicional Exemplo 1', descricao: 'Produto de exemplo para testar filtros por categoria.', preco: 10, precoPromocional: null, categoriaSlug: 'cookie-tradicional', etiqueta: 'Mais pedido', disponivel: true },
  { nome: 'Cookie Tradicional Exemplo 2', descricao: 'Produto de exemplo para testar filtros por categoria.', preco: 10, precoPromocional: 8.5, categoriaSlug: 'cookie-tradicional', etiqueta: '', disponivel: true },
  { nome: 'Cookie Tradicional Exemplo 3', descricao: 'Produto de exemplo para testar filtros por categoria.', preco: 11, precoPromocional: null, categoriaSlug: 'cookie-tradicional', etiqueta: '', disponivel: true },
  { nome: 'Mini Torta Exemplo 1', descricao: 'Produto de exemplo para testar a paginação.', preco: 18, precoPromocional: null, categoriaSlug: 'mini-torta-cookie', etiqueta: 'Novidade', disponivel: true },
  { nome: 'Mini Torta Exemplo 2', descricao: 'Produto de exemplo para testar a paginação.', preco: 18, precoPromocional: 15, categoriaSlug: 'mini-torta-cookie', etiqueta: '', disponivel: true },
  { nome: 'Potinho Exemplo 1', descricao: 'Produto de exemplo para testar a paginação.', preco: 17, precoPromocional: null, categoriaSlug: 'potinho-da-felicidade', etiqueta: 'Destaque', disponivel: true },
  { nome: 'Potinho Exemplo 2', descricao: 'Produto de exemplo para testar a paginação.', preco: 17, precoPromocional: null, categoriaSlug: 'potinho-da-felicidade', etiqueta: '', disponivel: true },
  { nome: 'Combo Exemplo 1', descricao: 'Combo de exemplo com vários cookies.', preco: 52, precoPromocional: 47, categoriaSlug: 'combos-tutookie', etiqueta: 'Mais pedido', disponivel: true },
  { nome: 'Combo Exemplo 2', descricao: 'Combo de exemplo com vários cookies.', preco: 90, precoPromocional: null, categoriaSlug: 'combos-tutookie', etiqueta: '', disponivel: true },
  { nome: 'Combo Exemplo 3', descricao: 'Combo de exemplo com vários cookies.', preco: 30, precoPromocional: null, categoriaSlug: 'combos-tutookie', etiqueta: 'Novidade', disponivel: false },
]

// Usuários de teste (FICTÍCIOS). As senhas são embaralhadas antes de salvar.
const users = [
  { nome: 'Administrador Tutookie', email: 'admin@tutookie.test', senha: 'admin123', perfil: 'admin' },
  { nome: 'Cliente Teste', email: 'cliente@tutookie.test', senha: 'cliente123', perfil: 'cliente' },
]

try {
  // O seed apaga os dados: nunca pode rodar no banco da loja publicada
  if (process.env.NODE_ENV === 'production') {
    throw new Error('O seed não pode ser usado na loja publicada.')
  }
  await connectDB(DEV_DB)

  await Promise.all([Category.deleteMany({}), Product.deleteMany({}), User.deleteMany({})])
  await Promise.all([Category.init(), Product.init(), User.init()]) // garante os índices

  const categoryIds = {}
  for (const { slug, ...data } of categories) {
    const created = await Category.create(data)
    categoryIds[slug] = created._id
  }

  for (const { categoriaSlug, ...data } of products) {
    await Product.create({ ...data, categoria: categoryIds[categoriaSlug] })
  }

  for (const user of users) {
    await User.create({ ...user, senha: await bcrypt.hash(user.senha, 10) })
  }

  console.log(
    `Seed concluído: ${categories.length} categorias, ${products.length} produtos e ${users.length} usuários.`,
  )
} catch (error) {
  console.error('Falha no seed:', error.message)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}