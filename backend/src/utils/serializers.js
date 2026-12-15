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
    porEncomenda: p.porEncomenda ?? false,
    antecedenciaHoras: p.antecedenciaHoras ?? 0,
  }
}

export function toNeighborhood(neighborhood) {
  const n = plain(neighborhood)
  return { id: String(n._id), nome: n.nome, taxa: n.taxa, ativo: n.ativo }
}

export function toStore(store) {
  const s = plain(store)
  return {
    whatsapp: s.whatsapp,
    pixChave: s.pixChave ?? '',
    pixNome: s.pixNome ?? '',
  }
}

export function toOrder(order) {
  const o = plain(order)
  return {
    id: String(o._id),
    numero: o.numero,
    cliente: {
      nome: o.cliente?.nome ?? '',
      telefone: o.cliente?.telefone ?? '',
    },
    endereco: {
      rua: o.endereco?.rua ?? '',
      numero: o.endereco?.numero ?? '',
      bairro: o.endereco?.bairro ?? '',
      complemento: o.endereco?.complemento ?? '',
    },
    itens: (o.itens ?? []).map((item) => ({
      produtoId: String(item.produto),
      nome: item.nome,
      precoUnitario: item.precoUnitario,
      quantidade: item.quantidade,
      subtotal: item.subtotal,
    })),
    subtotal: o.subtotal,
    taxaEntrega: o.taxaEntrega,
    total: o.total,
    pagamento: o.pagamento,
    status: o.status,
    observacao: o.observacao ?? '',
    agendamento: o.agendamento ?? null,
    criadoEm: o.createdAt,
  }
}