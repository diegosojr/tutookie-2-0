// Transformam os registros do banco no formato que a API devolve.
// (Assim a senha nunca sai na resposta.)
const plain = (doc) => (typeof doc.toObject === 'function' ? doc.toObject() : doc)

export function toUser(user) {
  const u = plain(user)
  return { id: String(u._id), nome: u.nome, email: u.email, perfil: u.perfil }
}

export function toCategory(category, totalProdutos) {
  const c = plain(category)
  return {
    id: String(c._id),
    nome: c.nome,
    descricao: c.descricao ?? '',
    ...(totalProdutos !== undefined ? { totalProdutos } : {}),
  }
}

export function toProduct(product) {
  const p = plain(product)
  // "populated" = a categoria veio com os dados completos (e não só o id)
  const populated =
    p.categoria && typeof p.categoria === 'object' && p.categoria.nome !== undefined

  return {
    id: String(p._id),
    nome: p.nome,
    descricao: p.descricao,
    preco: p.preco,
    precoPromocional: p.precoPromocional ?? null,
    imagem: p.imagem ?? '',
    categoriaId: String(populated ? p.categoria._id : p.categoria),
    categoriaNome: populated ? p.categoria.nome : undefined,
    etiqueta: p.etiqueta ?? '',
    disponivel: p.disponivel,
  }
}