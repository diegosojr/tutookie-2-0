// Documentação da API (formato OpenAPI), exibida em /docs.
const jsonBody = (schema, example) => ({
  required: true,
  content: { 'application/json': { schema, ...(example ? { example } : {}) } },
})
const ok = (description, ref) => ({
  description,
  content: { 'application/json': { schema: { $ref: ref } } },
})
const erro = (description) => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } },
})
const idParam = (nome) => ({
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'string' },
  description: `ID ${nome} (24 caracteres, vem da listagem)`,
})
const protegido = [{ bearerAuth: [] }]

const queryParam = (name, description, schema = { type: 'string' }) => ({
  name,
  in: 'query',
  required: false,
  description,
  schema,
})

const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'API Tutookie 2.0',
    version: '1.0.0',
    description:
      'API REST da Tutookie 2.0 (Fase 2): autenticação, categorias e produtos. ' +
      'Para rotas protegidas: faça login, clique em "Authorize" e cole o token. ' +
      'Leitura é pública; criar, editar e excluir exige perfil admin (401 sem login, 403 para cliente).',
  },
  servers: [{ url: 'http://localhost:3000', description: 'Servidor local' }],
  tags: [
    { name: 'Sistema' },
    { name: 'Autenticação' },
    { name: 'Categorias' },
    { name: 'Produtos' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Erro: {
        type: 'object',
        properties: {
          message: { type: 'string', example: 'Dados inválidos. Corrija os campos indicados.' },
          errors: {
            type: 'object',
            additionalProperties: { type: 'string' },
            example: { nome: 'Informe o nome do produto.' },
          },
        },
      },
      Usuario: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          nome: { type: 'string' },
          email: { type: 'string' },
          perfil: { type: 'string', enum: ['admin', 'cliente'] },
        },
      },
      RespostaAuth: {
        type: 'object',
        properties: {
          token: { type: 'string' },
          user: { $ref: '#/components/schemas/Usuario' },
        },
      },
      Categoria: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          nome: { type: 'string', example: 'Cookies Premium' },
          descricao: { type: 'string' },
          totalProdutos: { type: 'integer', example: 4 },
        },
      },
      CategoriaEntrada: {
        type: 'object',
        required: ['nome'],
        properties: {
          nome: { type: 'string', example: 'Categoria de Teste' },
          descricao: { type: 'string', example: 'Descrição opcional.' },
        },
      },
      Produto: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          nome: { type: 'string' },
          descricao: { type: 'string' },
          preco: { type: 'number', example: 14 },
          precoPromocional: { type: 'number', nullable: true, example: 12.5 },
          imagem: { type: 'string' },
          categoriaId: { type: 'string' },
          categoriaNome: { type: 'string' },
          etiqueta: { type: 'string', enum: ['', 'Novidade', 'Mais pedido', 'Destaque'] },
          disponivel: { type: 'boolean' },
          complementos: { type: 'array', items: { $ref: '#/components/schemas/GrupoComplementos' } },
          combo: {
            type: 'object',
            nullable: true,
            description: 'Só nos combos. No detalhe do produto traz também `opcoes` (sabores)',
            properties: {
              quantidade: { type: 'integer', example: 5 },
              maxPorSabor: { type: 'integer', example: 2, description: '0 = sem limite' },
              produtos: { type: 'array', items: { type: 'string' } },
            },
          },
        },
      },
      GrupoComplementos: {
        type: 'object',
        description: 'tamanho: a opção define o preço (só um grupo). adicional: soma ao preço',
        properties: {
          id: { type: 'string' },
          nome: { type: 'string', example: 'Tamanho' },
          tipo: { type: 'string', enum: ['tamanho', 'adicional'] },
          obrigatorio: { type: 'boolean' },
          variasOpcoes: { type: 'boolean' },
          opcoes: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                nome: { type: 'string', example: '500 g' },
                preco: { type: 'number', example: 55 },
              },
            },
          },
        },
      },
      ProdutoEntrada: {
        type: 'object',
        required: ['nome', 'descricao', 'preco', 'categoriaId'],
        properties: {
          nome: { type: 'string', example: 'Cookie de Teste' },
          descricao: { type: 'string', example: 'Cookie criado para testar a API.' },
          preco: { type: 'number', example: 12 },
          precoPromocional: { type: 'number', nullable: true, example: 10 },
          categoriaId: { type: 'string', example: 'COLE-AQUI-O-ID-DA-CATEGORIA' },
          etiqueta: { type: 'string', example: 'Novidade' },
          disponivel: { type: 'boolean', example: true },
          complementos: { example: [], type: 'array', items: { $ref: '#/components/schemas/GrupoComplementos' } },
          combo: {
            type: 'object',
            nullable: true,
            example: null,
            description: 'Envie só para cadastrar um combo; null = produto comum',
            properties: {
              quantidade: { type: 'integer', example: 5 },
              maxPorSabor: { type: 'integer', example: 2, description: '0 = sem limite' },
              produtos: { type: 'array', items: { type: 'string' } },
            },
          },
          imagem: { type: 'string', example: '' },
        },
      },
      ListaProdutos: {
        type: 'object',
        properties: {
          data: { type: 'array', items: { $ref: '#/components/schemas/Produto' } },
          page: { type: 'integer' },
          limit: { type: 'integer' },
          total: { type: 'integer' },
          totalPages: { type: 'integer' },
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Sistema'],
        summary: 'Verifica se a API e o banco estão funcionando',
        responses: { 200: { description: 'API no ar' } },
      },
    },

    // ---------- Autenticação ----------
    '/api/auth/register': {
      post: {
        tags: ['Autenticação'],
        summary: 'Cadastra um novo cliente',
        requestBody: jsonBody(
          {
            type: 'object',
            required: ['nome', 'email', 'senha'],
            properties: {
              nome: { type: 'string', example: 'Maria Silva' },
              email: { type: 'string', example: 'maria@exemplo.com' },
              senha: { type: 'string', example: 'minhasenha123' },
            },
          },
        ),
        responses: {
          201: ok('Cadastro criado (perfil sempre "cliente")', '#/components/schemas/RespostaAuth'),
          400: erro('Dados inválidos'),
          409: erro('E-mail já cadastrado'),
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Autenticação'],
        summary: 'Faz login e devolve o token',
        requestBody: jsonBody(
          {
            type: 'object',
            required: ['email', 'senha'],
            properties: {
              email: { type: 'string', example: 'admin@tutookie.test' },
              senha: { type: 'string', example: 'admin123' },
            },
          },
        ),
        responses: {
          200: ok('Login realizado', '#/components/schemas/RespostaAuth'),
          400: erro('Dados inválidos'),
          401: erro('E-mail ou senha incorretos'),
          429: erro('Muitas tentativas; aguarde 15 minutos'),
        },
      },
    },
    '/api/auth/senha': {
      put: {
        tags: ['Autenticação'],
        summary: 'Troca a senha e encerra os logins nos outros aparelhos',
        security: protegido,
        requestBody: jsonBody({
          type: 'object',
          required: ['senhaAtual', 'novaSenha'],
          properties: {
            senhaAtual: { type: 'string', example: 'senha-atual' },
            novaSenha: { type: 'string', example: 'nova-senha-segura' },
          },
        }),
        responses: {
          200: ok('Senha alterada; use o novo token', '#/components/schemas/RespostaAuth'),
          400: erro('Dados inválidos ou senha atual incorreta'),
          401: erro('Sem login'),
          429: erro('Muitas tentativas; aguarde 15 minutos'),
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Autenticação'],
        summary: 'Mostra os dados do usuário logado',
        security: protegido,
        responses: {
          200: { description: 'Usuário logado' },
          401: erro('Sem login ou token inválido'),
        },
      },
    },

    // ---------- Categorias ----------
    '/api/categorias': {
      get: {
        tags: ['Categorias'],
        summary: 'Lista as categorias (com o total de produtos de cada uma)',
        responses: {
          200: {
            description: 'Lista de categorias',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/Categoria' } },
              },
            },
          },
        },
      },
      post: {
        tags: ['Categorias'],
        summary: 'Cria uma categoria (admin)',
        security: protegido,
        requestBody: jsonBody({ $ref: '#/components/schemas/CategoriaEntrada' }),
        responses: {
          201: ok('Categoria criada', '#/components/schemas/Categoria'),
          400: erro('Dados inválidos'),
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
          409: erro('Já existe uma categoria com esse nome'),
        },
      },
    },
    '/api/categorias/ordem': {
      put: {
        tags: ['Categorias'],
        summary: 'Muda a ordem das categorias na loja (admin)',
        security: protegido,
        requestBody: jsonBody({
          type: 'object',
          required: ['ids'],
          properties: { ids: { type: 'array', items: { type: 'string' } } },
        }),
        responses: {
          204: { description: 'Ordem salva' },
          400: erro('Lista inválida'),
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
        },
      },
    },
    '/api/categorias/{id}': {
      get: {
        tags: ['Categorias'],
        summary: 'Detalha uma categoria',
        parameters: [idParam('da categoria')],
        responses: {
          200: ok('Categoria', '#/components/schemas/Categoria'),
          404: erro('Categoria não encontrada'),
        },
      },
      put: {
        tags: ['Categorias'],
        summary: 'Edita uma categoria (admin)',
        security: protegido,
        parameters: [idParam('da categoria')],
        requestBody: jsonBody({ $ref: '#/components/schemas/CategoriaEntrada' }),
        responses: {
          200: ok('Categoria atualizada', '#/components/schemas/Categoria'),
          400: erro('Dados inválidos'),
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
          404: erro('Categoria não encontrada'),
          409: erro('Já existe uma categoria com esse nome'),
        },
      },
      delete: {
        tags: ['Categorias'],
        summary: 'Exclui uma categoria (admin). Bloqueado se ela tiver produtos',
        security: protegido,
        parameters: [idParam('da categoria')],
        responses: {
          204: { description: 'Categoria excluída' },
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
          404: erro('Categoria não encontrada'),
          409: erro('A categoria possui produtos'),
        },
      },
    },

    // ---------- Produtos ----------
    '/api/produtos': {
      get: {
        tags: ['Produtos'],
        summary: 'Lista produtos com filtros e paginação',
        parameters: [
          queryParam('q', 'Texto da busca (nome ou descrição, ignora acentos)'),
          queryParam('categoria', 'ID da categoria'),
          queryParam('promo', 'Use 1 para só produtos em promoção', { type: 'string', enum: ['1'] }),
          queryParam('disponivel', 'sim ou nao', { type: 'string', enum: ['sim', 'nao'] }),
          queryParam('destaque', 'Use 1 para só destaques (disponíveis com etiqueta)', { type: 'string', enum: ['1'] }),
          queryParam('tipo', 'combo ou simples', { type: 'string', enum: ['combo', 'simples'] }),
          queryParam('pagina', 'Número da página (padrão 1)', { type: 'integer' }),
          queryParam('limite', 'Itens por página (padrão 8, máximo 50)', { type: 'integer' }),
        ],
        responses: {
          200: ok('Lista paginada', '#/components/schemas/ListaProdutos'),
          400: erro('Filtro inválido'),
        },
      },
      post: {
        tags: ['Produtos'],
        summary: 'Cria um produto (admin)',
        security: protegido,
        requestBody: jsonBody({ $ref: '#/components/schemas/ProdutoEntrada' }),
        responses: {
          201: ok('Produto criado', '#/components/schemas/Produto'),
          400: erro('Dados inválidos'),
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
          409: erro('Já existe um produto com esse nome'),
        },
      },
    },
    '/api/produtos/ordem': {
      put: {
        tags: ['Produtos'],
        summary: 'Muda a ordem dos produtos e combos na loja (admin)',
        security: protegido,
        requestBody: jsonBody({
          type: 'object',
          required: ['ids'],
          properties: { ids: { type: 'array', items: { type: 'string' } } },
        }),
        responses: {
          204: { description: 'Ordem salva' },
          400: erro('Lista inválida'),
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
        },
      },
    },
    '/api/produtos/{id}': {
      get: {
        tags: ['Produtos'],
        summary: 'Detalha um produto',
        parameters: [idParam('do produto')],
        responses: {
          200: ok('Produto', '#/components/schemas/Produto'),
          404: erro('Produto não encontrado'),
        },
      },
      put: {
        tags: ['Produtos'],
        summary: 'Edita um produto (admin)',
        security: protegido,
        parameters: [idParam('do produto')],
        requestBody: jsonBody({ $ref: '#/components/schemas/ProdutoEntrada' }),
        responses: {
          200: ok('Produto atualizado', '#/components/schemas/Produto'),
          400: erro('Dados inválidos'),
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
          404: erro('Produto não encontrado'),
          409: erro('Já existe um produto com esse nome'),
        },
      },
      delete: {
        tags: ['Produtos'],
        summary: 'Exclui um produto (admin)',
        security: protegido,
        parameters: [idParam('do produto')],
        responses: {
          204: { description: 'Produto excluído' },
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
          404: erro('Produto não encontrado'),
        },
      },
    },
  },
}

export default swaggerSpec