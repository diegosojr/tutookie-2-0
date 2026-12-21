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
    combo: p.combo
      ? {
          quantidade: p.combo.quantidade,
          maxPorSabor: p.combo.maxPorSabor ?? 0,
          produtos: (p.combo.produtos ?? []).map(String),
        }
      : null,
    complementos: (p.complementos ?? []).map((group) => ({
      id: String(group._id),
      nome: group.nome,
      tipo: group.tipo,
      obrigatorio: group.obrigatorio,
      variasOpcoes: group.variasOpcoes,
      opcoes: group.opcoes.map((option) => ({
        id: String(option._id),
        nome: option.nome,
        preco: option.preco,
      })),
    })),
  }
}

// Sabor que pode ser escolhido em um combo
export function toComboOption(product) {
  const { id, nome, descricao, imagem, porEncomenda, antecedenciaHoras } =
    toProduct(product)
  return { id, nome, descricao, imagem, porEncomenda, antecedenciaHoras }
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
    horarios: s.horarios.map(({ aberto, abre, fecha, extras }) => ({
      aberto,
      abre,
      fecha,
      extras: (extras ?? []).map((period) => ({
        abre: period.abre,
        fecha: period.fecha,
      })),
    })),
    fechadaTemporariamente: s.fechadaTemporariamente ?? false,
    retiradaAtiva: s.retiradaAtiva ?? false,
    retiradaEndereco: s.retiradaEndereco ?? '',
    retiradaReferencia: s.retiradaReferencia ?? '',
  }
}

export function toStoreImages(images) {
  const i = plain(images)
  return { logo: i.logo ?? '', banner: i.banner ?? '', favicon: i.favicon ?? '' }
}

export function toCoupon(coupon) {
  const c = plain(coupon)
  return {
    id: String(c._id),
    codigo: c.codigo,
    tipo: c.tipo,
    valor: c.valor,
    escopo: c.escopo,
    categorias: (c.categorias ?? []).map(String),
    produtos: (c.produtos ?? []).map(String),
    pedidoMinimo: c.pedidoMinimo ?? 0,
    validoAte: c.validoAte ?? '',
    limiteUsos: c.limiteUsos ?? null,
    usos: c.usos ?? 0,
    ativo: c.ativo,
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
    tipoEntrega: o.tipoEntrega ?? 'entrega',
    endereco: {
      rua: o.endereco?.rua ?? '',
      numero: o.endereco?.numero ?? '',
      bairro: o.endereco?.bairro ?? '',
      complemento: o.endereco?.complemento ?? '',
      referencia: o.endereco?.referencia ?? '',
    },
    itens: (o.itens ?? []).map((item) => ({
      produtoId: String(item.produto),
      nome: item.nome,
      precoUnitario: item.precoUnitario,
      quantidade: item.quantidade,
      subtotal: item.subtotal,
      escolhas: (item.escolhas ?? []).map((choice) => ({
        produtoId: String(choice.produto),
        nome: choice.nome,
        quantidade: choice.quantidade,
      })),
      complementos: (item.complementos ?? []).map(({ grupo, nome, tipo, preco }) => ({
        grupo,
        nome,
        tipo,
        preco,
      })),
    })),
    subtotal: o.subtotal,
    cupom: o.cupom ? { codigo: o.cupom.codigo, tipo: o.cupom.tipo } : null,
    desconto: o.desconto ?? 0,
    taxaEntrega: o.taxaEntrega,
    total: o.total,
    pagamento: o.pagamento,
    pago: o.pago ?? false,
    // Só no pagamento em parte (zero = não pagou nada, ou pagou tudo)
    valorPago: o.pago ? 0 : (o.valorPago ?? 0),
    edicoes: o.edicoes ?? 0,
    trocoPara: o.trocoPara ?? null,
    status: o.status,
    observacao: o.observacao ?? '',
    agendamento: o.agendamento ?? null,
    criadoEm: o.createdAt,
  }
}