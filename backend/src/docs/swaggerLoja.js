// Documentação (OpenAPI) de bairros, pedidos, cupons e loja.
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
const query = (name, description, schema = { type: 'string' }) => ({
  name,
  in: 'query',
  description,
  schema,
})
const filtrosPedidos = [
  query('q', 'Nome do cliente, telefone ou número do pedido'),
  query('status', 'novo, confirmado, em_preparo, saiu_para_entrega, entregue ou cancelado'),
  query('pagamento', 'pix, cartao ou dinheiro'),
  query('tipoEntrega', 'entrega ou retirada'),
  query('bairro', 'Nome do bairro'),
  query('categoria', 'ID da categoria: pedidos com pelo menos um produto dela'),
  query('periodo', '"pedido" = data da compra (padrão); "entrega" = data agendada'),
  query('de', 'Data inicial (AAAA-MM-DD)'),
  query('ate', 'Data final (AAAA-MM-DD)'),
]
const paginacao = [
  query('pagina', 'Página (padrão 1)', { type: 'integer' }),
  query('limite', 'Itens por página (padrão 10, máximo 50)', { type: 'integer' }),
]

export default {
  tags: [{ name: 'Bairros' }, { name: 'Pedidos' }, { name: 'Cupons' }, { name: 'Loja' }],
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
        horarios: {
          type: 'array',
          description: '7 dias, começando no domingo. Fechar às 00:00 = fim do dia',
          items: {
            type: 'object',
            properties: {
              aberto: { type: 'boolean', example: true },
              abre: { type: 'string', example: '08:00' },
              fecha: {
                type: 'string',
                example: '22:00',
                description: 'Antes de "abre" = fecha na madrugada do dia seguinte',
              },
              extras: {
                type: 'array',
                description: 'Outros horários do mesmo dia (até 2), sem repetir o principal',
                items: {
                  type: 'object',
                  properties: { abre: { type: 'string' }, fecha: { type: 'string' } },
                },
                example: [],
              },
            },
          },
        },
        fechadaTemporariamente: { type: 'boolean', example: false },
        retiradaAtiva: { type: 'boolean', example: true },
        retiradaEndereco: {
          type: 'string',
          example: 'Rua das Flores, 100 - Centro',
          description: 'Obrigatório com a retirada ativa',
        },
        retiradaReferencia: { type: 'string', example: 'Ao lado da praça' },
      },
    },
    ImagensLoja: {
      type: 'object',
      description: 'Imagens em data URL (JPG, PNG ou WebP). Vazio = imagem padrão',
      properties: {
        logo: { type: 'string', example: '' },
        banner: { type: 'string', example: '' },
        favicon: { type: 'string', example: '' },
      },
    },
    CupomEntrada: {
      type: 'object',
      required: ['codigo', 'tipo'],
      properties: {
        codigo: { type: 'string', example: 'NATAL10' },
        tipo: { type: 'string', enum: ['porcentagem', 'valor', 'frete_gratis'] },
        valor: { type: 'number', example: 10, description: 'Porcentagem ou reais' },
        escopo: { type: 'string', enum: ['todos', 'categorias', 'produtos'] },
        categorias: { type: 'array', items: { type: 'string' }, example: [] },
        produtos: { type: 'array', items: { type: 'string' }, example: [] },
        pedidoMinimo: { type: 'number', example: 0 },
        validoAte: { type: 'string', example: '2026-12-31', description: 'Vazio = não vence' },
        limiteUsos: { type: 'integer', nullable: true, example: 100 },
        ativo: { type: 'boolean', example: true },
      },
    },
    Cupom: {
      allOf: [
        { $ref: '#/components/schemas/CupomEntrada' },
        {
          type: 'object',
          properties: { id: { type: 'string' }, usos: { type: 'integer', example: 0 } },
        },
      ],
    },
    CupomConferido: {
      type: 'object',
      properties: {
        codigo: { type: 'string', example: 'NATAL10' },
        tipo: { type: 'string', example: 'porcentagem' },
        valor: { type: 'number', example: 10 },
        desconto: { type: 'number', example: 2.8 },
        freteGratis: { type: 'boolean', example: false },
      },
    },
    PedidoEntrada: {
      type: 'object',
      required: ['nome', 'telefone', 'pagamento', 'itens'],
      description: 'Na entrega, rua, numero, referencia e bairroId são obrigatórios',
      properties: {
        tipoEntrega: { type: 'string', enum: ['entrega', 'retirada'], example: 'entrega' },
        nome: { type: 'string', example: 'Cliente Teste' },
        telefone: { type: 'string', example: '(83) 99999-9999' },
        rua: { type: 'string', example: 'Rua das Flores' },
        numero: { type: 'string', example: '100' },
        complemento: { type: 'string', example: 'Apto 2' },
        referencia: { type: 'string', example: 'Ao lado da padaria' },
        bairroId: { type: 'string', example: 'COLE-AQUI-O-ID-DO-BAIRRO' },
        pagamento: { type: 'string', enum: ['pix', 'cartao', 'dinheiro'], example: 'pix' },
        trocoPara: {
          type: 'number',
          nullable: true,
          example: null,
          description: 'Só em dinheiro; não pode ser menor que o total',
        },
        observacao: { type: 'string', example: '' },
        cupom: { type: 'string', example: '', description: 'Opcional' },
        dataAgendamento: {
          type: 'string',
          example: '',
          description:
            'AAAA-MM-DD. Obrigatória com produto sob encomenda ou com a loja fechada',
        },
        horaAgendamento: {
          type: 'string',
          example: '',
          description: 'HH:MM, de 30 em 30 minutos, dentro do horário da loja',
        },
        itens: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              produtoId: { type: 'string', example: 'COLE-AQUI-O-ID-DO-PRODUTO' },
              quantidade: { type: 'integer', example: 2 },
              complementos: {
                type: 'array',
                description: 'Ids das opções de tamanho e complemento escolhidas',
                example: [],
                items: { type: 'string' },
              },
              escolhas: {
                type: 'array',
                description: 'Só nos combos: os sabores de cada combo',
                example: [],
                items: {
                  type: 'object',
                  properties: {
                    produtoId: { type: 'string' },
                    quantidade: { type: 'integer' },
                  },
                },
              },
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
        tipoEntrega: { type: 'string', enum: ['entrega', 'retirada'] },
        endereco: { type: 'object' },
        trocoPara: { type: 'number', nullable: true },
        pago: { type: 'boolean' },
        valorPago: { type: 'number', description: 'Quanto já pagou, no pagamento em parte' },
        edicoes: { type: 'integer', description: 'Quantas vezes foi editado' },
        itens: { type: 'array', items: { type: 'object' } },
        subtotal: { type: 'number' },
        cupom: { type: 'object', nullable: true, description: 'Código e tipo do cupom usado' },
        desconto: { type: 'number' },
        taxaEntrega: { type: 'number' },
        total: { type: 'number' },
        pagamento: { type: 'string', enum: ['pix', 'cartao', 'dinheiro'] },
        status: {
          type: 'string',
          enum: ['novo', 'confirmado', 'em_preparo', 'saiu_para_entrega', 'entregue', 'cancelado'],
        },
        observacao: { type: 'string' },
        agendamento: { type: 'string', nullable: true },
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
        resumo: {
          type: 'object',
          description: 'Totais dos pedidos filtrados, sem contar os cancelados',
          properties: {
            pedidos: { type: 'integer' },
            cancelados: { type: 'integer' },
            totalVendido: { type: 'number' },
            ticketMedio: { type: 'number' },
            descontos: { type: 'number' },
            entregas: { type: 'number' },
            categoria: {
              type: 'object',
              nullable: true,
              description: 'Só com o filtro de categoria: vendas dos produtos dela',
              properties: { totalVendido: { type: 'number' }, itens: { type: 'integer' } },
            },
          },
        },
        bairros: { type: 'array', items: { type: 'string' } },
      },
    },
  },
  paths: {
    '/api/cupons': {
      get: {
        tags: ['Cupons'],
        summary: 'Lista os cupons (admin)',
        security: protegido,
        responses: {
          200: {
            description: 'Lista de cupons',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/Cupom' } },
              },
            },
          },
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
        },
      },
      post: {
        tags: ['Cupons'],
        summary: 'Cria um cupom (admin)',
        security: protegido,
        requestBody: jsonBody({ $ref: '#/components/schemas/CupomEntrada' }),
        responses: {
          201: ok('Cupom criado', '#/components/schemas/Cupom'),
          400: erro('Dados inválidos'),
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
          409: erro('Já existe um cupom com esse nome'),
        },
      },
    },
    '/api/cupons/validar': {
      post: {
        tags: ['Cupons'],
        summary: 'Confere um cupom e calcula o desconto para os itens (público)',
        requestBody: jsonBody({
          type: 'object',
          required: ['codigo', 'itens'],
          properties: {
            codigo: { type: 'string', example: 'NATAL10' },
            tipoEntrega: { type: 'string', enum: ['entrega', 'retirada'], example: 'entrega' },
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
        }),
        responses: {
          200: ok('Cupom válido', '#/components/schemas/CupomConferido'),
          400: erro('Cupom inválido, vencido, esgotado ou que não vale para os itens'),
        },
      },
    },
    '/api/cupons/{id}': {
      get: {
        tags: ['Cupons'],
        summary: 'Detalha um cupom (admin)',
        security: protegido,
        parameters: [idParam('do cupom')],
        responses: {
          200: ok('Cupom', '#/components/schemas/Cupom'),
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
          404: erro('Cupom não encontrado'),
        },
      },
      put: {
        tags: ['Cupons'],
        summary: 'Edita, ativa ou desativa um cupom (admin)',
        security: protegido,
        parameters: [idParam('do cupom')],
        requestBody: jsonBody({ $ref: '#/components/schemas/CupomEntrada' }),
        responses: {
          200: ok('Cupom atualizado', '#/components/schemas/Cupom'),
          400: erro('Dados inválidos'),
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
          404: erro('Cupom não encontrado'),
          409: erro('Já existe um cupom com esse nome'),
        },
      },
      delete: {
        tags: ['Cupons'],
        summary: 'Exclui um cupom (admin). Os pedidos que já usaram não mudam',
        security: protegido,
        parameters: [idParam('do cupom')],
        responses: {
          204: { description: 'Cupom excluído' },
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
          404: erro('Cupom não encontrado'),
        },
      },
    },
    '/api/loja/imagens': {
      get: {
        tags: ['Loja'],
        summary: 'Mostra a logomarca, o banner e o ícone enviados pelo painel',
        responses: { 200: ok('Imagens da loja', '#/components/schemas/ImagensLoja') },
      },
      put: {
        tags: ['Loja'],
        summary: 'Altera as imagens da loja (admin). Envie só as que mudaram',
        security: protegido,
        requestBody: jsonBody({ $ref: '#/components/schemas/ImagensLoja' }),
        responses: {
          200: ok('Imagens salvas', '#/components/schemas/ImagensLoja'),
          400: erro('Imagem inválida'),
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
        },
      },
    },
    '/api/pedidos/exportar': {
      get: {
        tags: ['Pedidos'],
        summary: 'Baixa os pedidos filtrados em planilha CSV (admin)',
        security: protegido,
        parameters: filtrosPedidos,
        responses: {
          200: {
            description: 'Planilha CSV',
            content: { 'text/csv': { schema: { type: 'string' } } },
          },
          400: erro('Filtro inválido'),
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
        },
      },
    },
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
        summary: 'Mostra o WhatsApp, a chave Pix e o horário de funcionamento',
        responses: { 200: ok('Configurações da loja', '#/components/schemas/Loja') },
      },
      put: {
        tags: ['Loja'],
        summary: 'Altera o WhatsApp, a chave Pix e o horário (admin)',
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
        summary: 'Lista os pedidos com filtros e totais (admin)',
        security: protegido,
        parameters: [...filtrosPedidos, ...paginacao],
        responses: {
          200: ok('Lista paginada', '#/components/schemas/ListaPedidos'),
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
        },
      },
    },
    '/api/pedidos/manual': {
      post: {
        tags: ['Pedidos'],
        summary: 'Cria um pedido pelo painel (admin)',
        security: protegido,
        requestBody: jsonBody({
          type: 'object',
          required: ['nome', 'tipoEntrega', 'pagamento', 'situacao', 'status', 'itens'],
          properties: {
            nome: { type: 'string', example: 'Maria' },
            telefone: { type: 'string', description: 'Opcional' },
            tipoEntrega: { type: 'string', enum: ['entrega', 'retirada'] },
            bairro: { type: 'string', description: 'Nome do bairro. Rua, número, complemento e referência também são opcionais' },
            taxaEntrega: { type: 'number', example: 8 },
            desconto: { type: 'number', example: 0 },
            pagamento: { type: 'string', enum: ['pix', 'cartao', 'dinheiro'] },
            situacao: { type: 'string', enum: ['a_pagar', 'pago', 'parcial'] },
            valorPago: { type: 'number', description: 'Só quando situacao é parcial' },
            dataAgendamento: { type: 'string', example: '2026-12-24' },
            horaAgendamento: { type: 'string', example: '15:00' },
            imprimir: { type: 'boolean' },
            status: {
              type: 'string',
              enum: ['confirmado', 'em_preparo', 'saiu_para_entrega', 'entregue'],
            },
            itens: {
              type: 'array',
              items: { type: 'object' },
              description: 'produtoId, quantidade, escolhas e complementos',
            },
          },
        }),
        responses: {
          201: ok('Pedido salvo', '#/components/schemas/Pedido'),
          400: erro('Dados inválidos'),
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
        parameters: paginacao,
        responses: {
          200: ok('Lista paginada (sem resumo e bairros)', '#/components/schemas/ListaPedidos'),
          401: erro('Sem login'),
        },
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
      put: {
        tags: ['Pedidos'],
        summary: 'Edita um pedido (admin)',
        security: protegido,
        parameters: [idParam('do pedido')],
        requestBody: jsonBody({
          type: 'object',
          required: ['nome', 'tipoEntrega', 'pagamento', 'situacao', 'edicoes', 'itens'],
          properties: {
            nome: { type: 'string', example: 'Maria' },
            telefone: { type: 'string', description: 'Opcional' },
            tipoEntrega: { type: 'string', enum: ['entrega', 'retirada'] },
            bairro: { type: 'string', description: 'Nome do bairro. Rua, número, complemento e referência também são opcionais' },
            taxaEntrega: { type: 'number', example: 8 },
            desconto: { type: 'number', example: 0 },
            pagamento: { type: 'string', enum: ['pix', 'cartao', 'dinheiro'] },
            situacao: { type: 'string', enum: ['a_pagar', 'pago', 'parcial'] },
            valorPago: { type: 'number', description: 'Só quando situacao é parcial' },
            dataAgendamento: { type: 'string', example: '2026-12-24' },
            horaAgendamento: { type: 'string', example: '15:00' },
            imprimir: { type: 'boolean' },
            edicoes: { type: 'integer', description: 'Valor atual do pedido, contra edições simultâneas' },
            itens: {
              type: 'array',
              items: { type: 'object' },
              description:
                'Item que já estava no pedido: linha (posição) e quantidade. Item novo: produtoId, quantidade, escolhas e complementos',
            },
          },
        }),
        responses: {
          200: ok('Pedido salvo', '#/components/schemas/Pedido'),
          400: erro('Dados inválidos'),
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
          404: erro('Pedido não encontrado'),
          409: erro('Pedido cancelado ou editado em outro aparelho'),
        },
      },
    },
    '/api/pedidos/alertas': {
      get: {
        tags: ['Pedidos'],
        summary: 'Pedidos novos e fila de impressão, consultados pelo painel (admin)',
        security: protegido,
        responses: {
          200: { description: 'total, novos, impressao (IDs) e, às vezes, um token renovado' },
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
        },
      },
    },
    '/api/pedidos/{id}/imprimir': {
      post: {
        tags: ['Pedidos'],
        summary: 'Retira o pedido da fila e devolve os dados para imprimir (admin)',
        security: protegido,
        parameters: [idParam('do pedido')],
        responses: {
          200: ok('Pedido', '#/components/schemas/Pedido'),
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
          409: erro('Outro computador já pegou este pedido'),
        },
      },
    },
    '/api/pedidos/{id}/pagamento': {
      patch: {
        tags: ['Pedidos'],
        summary: 'Marca o pedido como pago ou a pagar (admin)',
        security: protegido,
        parameters: [idParam('do pedido')],
        requestBody: jsonBody({
          type: 'object',
          required: ['pago'],
          properties: { pago: { type: 'boolean', example: true } },
        }),
        responses: {
          200: ok('Pedido atualizado', '#/components/schemas/Pedido'),
          400: erro('Dados inválidos'),
          401: erro('Sem login'),
          403: erro('Sem permissão (somente admin)'),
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
          properties: {
            status: { type: 'string', example: 'confirmado' },
            statusAtual: {
              type: 'string',
              example: 'novo',
              description: 'Opcional: só muda se o pedido ainda estiver neste status',
            },
          },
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