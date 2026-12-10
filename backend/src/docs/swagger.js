const erroResposta = {
  description: 'Erro',
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } },
}

const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'API Tutookie 2.0',
    version: '1.0.0',
    description:
      'API REST da Tutookie 2.0 (Fase 2): autenticação, categorias e produtos. ' +
      'Para rotas protegidas: faça login, clique em "Authorize" e cole o token.',
  },
  servers: [{ url: 'http://localhost:3000', description: 'Servidor local' }],
  tags: [{ name: 'Sistema' }, { name: 'Autenticação' }],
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
            example: { email: 'Este e-mail já está cadastrado.' },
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
    '/api/auth/register': {
      post: {
        tags: ['Autenticação'],
        summary: 'Cadastra um novo cliente',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['nome', 'email', 'senha'],
                properties: {
                  nome: { type: 'string', example: 'Maria Silva' },
                  email: { type: 'string', example: 'maria@exemplo.com' },
                  senha: { type: 'string', example: 'minhasenha123' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Cadastro criado (perfil sempre "cliente")',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/RespostaAuth' } } },
          },
          400: { ...erroResposta, description: 'Dados inválidos' },
          409: { ...erroResposta, description: 'E-mail já cadastrado' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Autenticação'],
        summary: 'Faz login e devolve o token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'senha'],
                properties: {
                  email: { type: 'string', example: 'admin@tutookie.test' },
                  senha: { type: 'string', example: 'admin123' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Login realizado',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/RespostaAuth' } } },
          },
          400: { ...erroResposta, description: 'Dados inválidos' },
          401: { ...erroResposta, description: 'E-mail ou senha incorretos' },
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Autenticação'],
        summary: 'Mostra os dados do usuário logado',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Usuário logado' },
          401: { ...erroResposta, description: 'Sem login ou token inválido' },
        },
      },
    },
  },
}

export default swaggerSpec