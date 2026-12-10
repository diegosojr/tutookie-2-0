// Documentação (OpenAPI) de bairros, pedidos e loja.
// É juntada à documentação principal em docs/spec.js.
const jsonBody = (schema) => ({
  required: true,
  content: { 'application/json': { schema } },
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
  description: `ID ${nome} (24 caracteres)`,
})
const protegido = [{ bearerAuth: [] }]

export default {
  tags: [{ name: 'Bairros' }, { name: 'Pedidos' }, { name: 'Loja' }],
  schemas: {
    Bairro: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        nome: { type: 'string', example: 'Centro' },
        taxa: { type: 'number', example: 5 },
        ativo: { type: 'boolean', example: true },
      },
    },
    BairroEntrada: {
      type: 'object',
      required: ['nome', 'taxa'],
      properties: {
        nome: { type: 'string', example: 'Centro' },
        taxa: { type: 'number', example: 5 },
        ativo: { type: 'boolean', example: true },
      },
    },
    Loja: {
      type: 'object',
      properties: {
        whatsapp: { type: 'string', example: '5583999597702' },
        pixChave: { type: 'string', example: '' },
        pixNome: { type: 'string', example: 'Tutookie Cookies' },
      },
    },
    PedidoEntrada: {
      type: 'object',
      required: ['nome', 'telefone', 'rua', 'numero', 'bairroId', 'pagamento', 'itens'],
      properties: {
        nome: { type: 'string', example: 'Cliente Teste' },
        telefone: { type: 'string', example: '(83) 99999-9999' },
        rua: { type: 'string', example: 'Rua das Flores' },
        numero: { type: 'string', example: '100' },
        complemento: { type: 'string', example: 'Apto 2' },
        bairroId: { type: 'string', example: 'COLE-AQUI-O-ID-DO-BAIRRO' },
        pagamento: { type: 'string', enum: ['pix', 'cartao', 'dinheiro'], example: 'pix' },
        observacao: { type: 'string', example: '' },
        itens: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              produtoId: { type: 'string', example: 'COLE-AQUI-O-ID-DO-PRODUTO' },
              quantidade: { type: 'integer', example: 2 },
            },
          },
        },
      },
    },
    Pedido: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        numero: { type: 'integer', example: 1 },
        cliente: { type: 'object' },
        endereco: { type: 'object' },
        itens: { type: 'array', items: { type: 'object' } },
        subtotal: { type: 'number' },
        taxaEntrega: { type: 'number' },
        total: { type: 'number' },
        pagamento: { type: 'string', enum: ['pix', 'cartao'] },
        status: {
          type: 'string',
          enum: ['novo', 'confirmado', 'em_preparo', 'saiu_para_entrega', 'entregue', 'cancelado'],
        },
        observacao: { type: 'string' },
        criadoEm: { type: 'string' },
      },
    },
    ListaPedidos: {
      type: 'object',
      properties: {
        data: { type: 'array', items: { $ref: '#/components/schemas/Pedido' } },
        page: { type: 'integer' },
        limit: { type: 'integer' },
        total: { type: 'integer' },
        totalPages: { type: 'integer' },
      },
    },
  },
  paths: {
    '/api/bairros': {
      get: {
        tags: ['Bairros'],
        summary: 'Lista os bairros e as taxas de entrega',
        responses: {
          200: {
            description: 'Lista de bairros',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/Bairro' } },
              },
            },
          },
        },
      },
      post: {
        tags: ['Bairros'],
        summary: 'Cadastra um bairro com a taxa de entrega (admin)',
        security: protegido,
        requestBody: jsonBody({ $ref: '#/components/schemas/BairroEntrada' }),
        responses: {
          201: ok('Bairro criado', '#/components/schemas/Bairro'),
          400: erro('Dados inválidos'),
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
          409: erro('Já existe um bairro com esse nome'),
        },
      },
    },
    '/api/bairros/{id}': {
      put: {
        tags: ['Bairros'],
        summary: 'Edita nome, taxa ou ativação do bairro (admin)',
        security: protegido,
        parameters: [idParam('do bairro')],
        requestBody: jsonBody({ $ref: '#/components/schemas/BairroEntrada' }),
        responses: {
          200: ok('Bairro atualizado', '#/components/schemas/Bairro'),
          400: erro('Dados inválidos'),
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
          404: erro('Bairro não encontrado'),
          409: erro('Já existe um bairro com esse nome'),
        },
      },
      delete: {
        tags: ['Bairros'],
        summary: 'Exclui um bairro (admin)',
        security: protegido,
        parameters: [idParam('do bairro')],
        responses: {
          204: { description: 'Bairro excluído' },
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
          404: erro('Bairro não encontrado'),
        },
      },
    },
    '/api/loja': {
      get: {
        tags: ['Loja'],
        summary: 'Mostra o WhatsApp e a chave Pix da loja',
        responses: { 200: ok('Configurações da loja', '#/components/schemas/Loja') },
      },
      put: {
        tags: ['Loja'],
        summary: 'Altera o WhatsApp e a chave Pix (admin)',
        security: protegido,
        requestBody: jsonBody({ $ref: '#/components/schemas/Loja' }),
        responses: {
          200: ok('Configurações salvas', '#/components/schemas/Loja'),
          400: erro('Dados inválidos'),
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
        },
      },
    },
    '/api/pedidos': {
      post: {
        tags: ['Pedidos'],
        summary: 'Cria um pedido (com ou sem login). O número é gerado em sequência',
        requestBody: jsonBody({ $ref: '#/components/schemas/PedidoEntrada' }),
        responses: {
          201: ok('Pedido criado', '#/components/schemas/Pedido'),
          400: erro('Dados inválidos'),
        },
      },
      get: {
        tags: ['Pedidos'],
        summary: 'Lista os pedidos, do mais novo ao mais antigo (admin)',
        security: protegido,
        parameters: [
          { name: 'status', in: 'query', schema: { type: 'string' }, description: 'Filtra por status' },
          { name: 'pagina', in: 'query', schema: { type: 'integer' } },
          { name: 'limite', in: 'query', schema: { type: 'integer' } },
        ],
        responses: {
          200: ok('Lista paginada', '#/components/schemas/ListaPedidos'),
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
        },
      },
    },
    '/api/pedidos/meus': {
      get: {
        tags: ['Pedidos'],
        summary: 'Lista os pedidos do cliente logado',
        security: protegido,
        responses: { 200: { description: 'Meus pedidos' }, 401: erro('Sem login') },
      },
    },
    '/api/pedidos/{id}': {
      get: {
        tags: ['Pedidos'],
        summary: 'Detalha um pedido (admin ou dono do pedido)',
        security: protegido,
        parameters: [idParam('do pedido')],
        responses: {
          200: ok('Pedido', '#/components/schemas/Pedido'),
          401: erro('Sem login'),
          403: erro('Sem permissão'),
          404: erro('Pedido não encontrado'),
        },
      },
    },
    '/api/pedidos/{id}/status': {
      patch: {
        tags: ['Pedidos'],
        summary: 'Muda o status do pedido (admin)',
        security: protegido,
        parameters: [idParam('do pedido')],
        requestBody: jsonBody({
          type: 'object',
          required: ['status'],
          properties: { status: { type: 'string', example: 'confirmado' } },
        }),
        responses: {
          200: ok('Pedido atualizado', '#/components/schemas/Pedido'),
          400: erro('Status inválido'),
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
          404: erro('Pedido não encontrado'),
        },
      },
    },
  },
}