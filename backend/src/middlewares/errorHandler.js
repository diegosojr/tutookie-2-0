const DUPLICATE_MESSAGES = {
  nome: 'Já existe um registro com esse nome.',
  email: 'Já existe uma conta com esse e-mail.',
  codigo: 'Já existe um cupom com esse nome.',
}

// Todo erro do servidor passa por aqui e vira uma resposta organizada.
export default function errorHandler(err, req, res, next) {
  // 400 - dados inválidos 
  if (err.name === 'ValidationError' && err.errors) {
    const errors = {}
    for (const [field, detail] of Object.entries(err.errors)) {
      // No formulário, o campo da categoria se chama "categoriaId"
      const key = field === 'categoria' ? 'categoriaId' : field
      errors[key] =
        detail.name === 'CastError'
          ? 'Valor inválido para este campo.'
          : detail.message
    }
    return res
      .status(400)
      .json({ message: 'Dados inválidos. Corrija os campos indicados.', errors })
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Identificador inválido.' })
  }

  if (err.code === 11000) {
    const errors = {}
    for (const field of Object.keys(err.keyPattern ?? {})) {
      errors[field] =
        DUPLICATE_MESSAGES[field] ?? 'Já existe um registro com esse valor.'
    }
    const message = Object.values(errors)[0] ?? 'Registro duplicado.'
    return res.status(409).json({ message, errors })
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'O corpo da requisição não é um JSON válido.' })
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'A requisição é grande demais. Envie uma imagem menor.' })
  }

  const status = err.status || 500
  if (status >= 500) console.error(err)

  res.status(status).json({
    message: status >= 500 ? 'Erro interno do servidor.' : err.message,
    ...(err.errors ? { errors: err.errors } : {}),
  })
}