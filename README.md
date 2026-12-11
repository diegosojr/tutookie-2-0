# Tutookie 2.0 — Plataforma de Catálogo e Gerenciamento de Produtos

Aplicação web completa (**banco de dados + backend + frontend**) desenvolvida na
disciplina **Criar Serviços Web com REST** (Fase 2). É a loja virtual e o painel
administrativo da marca **Tutookie Cookies** (Campina Grande — Paraíba): clientes
consultam o catálogo e criam conta; o administrador gerencia **produtos** e
**categorias**.

- **Frontend:** React + Vite (JavaScript), React Router, Context API.
- **Backend:** Node.js + Express, API REST com autenticação JWT e autorização por perfil.
- **Banco de dados:** MongoDB (MongoDB Atlas) com Mongoose.
- **Documentação da API:** Swagger em `http://localhost:3000/docs`.

## Identificação

| | |
|---|---|
| **Responsabilidade** | Trabalho individual (confirmado com a professora) |
| **Integrante** | Diego Silva Oliveira Júnior |
| **E-mail de contato** | diego.junior@maisunifacisa.com.br |
| **Repositório** | https://github.com/diegosojr/tutookie-2-0 |

## Problema que resolve

A Tutookie, uma marca de cookies artesanais, precisa apresentar seus produtos de
forma moderna e manter o catálogo atualizado **sem alterar o código**. O sistema
separa a vitrine (clientes) da área de gestão (administrador), guarda os dados em
um banco de dados e protege as ações de gestão por perfil de acesso.

**Quem usa:** clientes (consultam produtos, promoções e criam conta) e o
administrador (cadastra, edita e exclui produtos e categorias).

## Entidades e relacionamento

```text
Categoria 1 ────────< N Produto
(uma categoria possui vários produtos; cada produto pertence a uma categoria)

Usuário (perfil: admin ou cliente)
```

| Entidade | Campos |
|---|---|
| **Categoria** | `nome` (único), `descricao` |
| **Produto** | `nome` (único), `descricao`, `preco`, `precoPromocional`, `imagem`, `categoria` (referência), `etiqueta`, `disponivel` |
| **Usuário** | `nome`, `email` (único), `senha` (guardada com hash), `perfil` |

## Requisitos da entrega e onde estão

| Requisito | Onde está / como verificar |
|---|---|
| CRUD de 2 entidades relacionadas | Produtos e Categorias: painel admin (`/admin/produtos` e `/admin/categorias`) e API (`/api/produtos`, `/api/categorias`) |
| Autenticação | Cadastro (`/cadastro`), login (`/login`) e logout; API `POST /api/auth/register` e `POST /api/auth/login` |
| Autorização por perfil | Rotas e botões do admin escondidos para cliente no front; a API devolve **401** (sem login) e **403** (cliente) |
| Validações no backend | Erros **400** e **409** com mensagens por campo, exibidos nos formulários |
| Listagem com filtros e paginação | `/produtos` (front) e `GET /api/produtos` (busca, categoria, promoção, página) |
| Dados no MongoDB | Coleções `categories`, `products` e `users` no banco `tutookie` |
| Swagger | `http://localhost:3000/docs` |
| `.env` fora do repositório | Apenas `.env.example` versionado (backend e frontend) |

## Estrutura do repositório

```text
tutookie-2-0/
├── backend/
│   ├── src/
│   │   ├── config/         conexão com o MongoDB
│   │   ├── controllers/    regras de cada rota (auth, categorias, produtos)
│   │   ├── docs/           documentação Swagger (OpenAPI)
│   │   ├── middlewares/    authenticate (401), authorize (403), errorHandler (400/409...)
│   │   ├── models/         Category, Product, User (Mongoose)
│   │   ├── routes/         authRoutes, categoryRoutes, productRoutes
│   │   ├── utils/          funções de apoio
│   │   ├── app.js          configuração do Express
│   │   ├── seed.js         dados iniciais
│   │   └── server.js       inicialização
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/images/      logomarca, banner e ícone padrão
│   ├── src/
│   │   ├── components/     Header, CategoryNav, ProductCard, ProductForm, Pagination...
│   │   ├── contexts/       AuthContext e AuthProvider (Context API)
│   │   ├── hooks/          useAuth, useAsyncData, useRouteTitle, useFavicon
│   │   ├── layouts/        PublicLayout, AdminLayout
│   │   ├── pages/          public/ e admin/
│   │   ├── routes/         ProtectedRoute
│   │   ├── services/       api, authService, productService (chamadas à API)
│   │   ├── styles/ e utils/
│   │   ├── App.jsx e main.jsx
│   ├── .env.example
│   └── package.json
└── README.md
```

## Como executar

**Requisitos:** Node.js 20.19 ou superior (LTS recomendado), Git e uma conta
gratuita no [MongoDB Atlas](https://www.mongodb.com/atlas) (ou um MongoDB local).

### 1. Clonar

```bash
git clone https://github.com/diegosojr/tutookie-2-0.git
cd tutookie-2-0
```

### 2. Banco de dados (MongoDB Atlas)

1. Crie um cluster gratuito.
2. Crie um usuário de banco de dados (de preferência com senha só de letras e números).
3. Em **Network Access**, libere o seu IP (em desenvolvimento, `0.0.0.0/0`).
4. Em **Connect > Drivers**, copie a *connection string* e troque `<db_password>` pela senha.

### 3. Backend

```bash
cd backend
npm install
```

Crie o arquivo `.env` a partir do modelo (Windows PowerShell: `Copy-Item .env.example .env`;
Mac/Linux: `cp .env.example .env`) e preencha:

| Variável | Descrição |
|---|---|
| `PORT` | Porta da API (padrão `3000`) |
| `CLIENT_URL` | Endereço do frontend permitido no CORS (`http://localhost:5173`) |
| `MONGODB_URI` | *Connection string* do MongoDB |
| `JWT_SECRET` | Sequência longa e aleatória usada para assinar os tokens |
| `JWT_EXPIRES_IN` | Validade do token (padrão `7d`) |

Popule o banco e inicie a API:

```bash
npm run seed    # cria categorias, produtos e usuários de teste (APAGA os dados atuais)
npm run dev     # API em http://localhost:3000 (Swagger em /docs)
```

### 4. Frontend (em outro terminal)

```bash
cd frontend
npm install
npm run dev     # site em http://localhost:5173
```

Opcional: para usar outro endereço de API, crie `frontend/.env` com
`VITE_API_URL=http://localhost:3000` (veja `frontend/.env.example`).

Outros comandos do frontend: `npm run lint` e `npm run build`.

## Usuários de teste (criados pelo `npm run seed`)

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | `admin@tutookie.test` | `admin123` |
| Cliente | `cliente@tutookie.test` | `cliente123` |

Novos clientes também podem se cadastrar em `/cadastro` (todo cadastro vira perfil
`cliente`).

## API REST

Base: `http://localhost:3000/api`. Documentação interativa: `http://localhost:3000/docs`
(faça login em `POST /auth/login`, clique em **Authorize** e cole o token).

| Método e rota | Acesso | Descrição |
|---|---|---|
| `GET /health` | Público | Estado da API e do banco |
| `POST /auth/register` | Público | Cadastra um cliente |
| `POST /auth/login` | Público | Login; devolve token JWT |
| `GET /auth/me` | Logado | Dados do usuário logado |
| `GET /categorias` | Público | Lista categorias (com total de produtos) |
| `GET /categorias/:id` | Público | Detalha uma categoria |
| `POST /categorias` | Admin | Cria categoria |
| `PUT /categorias/:id` | Admin | Edita categoria |
| `DELETE /categorias/:id` | Admin | Exclui categoria (bloqueado se tiver produtos) |
| `GET /produtos` | Público | Lista produtos com filtros e paginação |
| `GET /produtos/:id` | Público | Detalha um produto |
| `POST /produtos` | Admin | Cria produto |
| `PUT /produtos/:id` | Admin | Edita produto |
| `DELETE /produtos/:id` | Admin | Exclui produto |

### Autorização por perfil

| Ação | Visitante | Cliente | Admin |
|---|---|---|---|
| Consultar categorias e produtos | ✅ | ✅ | ✅ |
| Criar, editar e excluir categorias e produtos | ❌ 401 | ❌ 403 | ✅ |

### Códigos de resposta

`200` OK · `201` criado · `204` excluído · `400` dados inválidos · `401` sem login ou
token inválido · `403` sem permissão · `404` não encontrado · `409` conflito
(nome ou e-mail repetido; categoria com produtos) · `413` requisição grande demais.

Os erros seguem o formato `{ "message": "...", "errors": { "campo": "mensagem" } }`.

### Filtros e paginação (`GET /api/produtos`)

| Parâmetro | Descrição |
|---|---|
| `q` | Busca no nome e na descrição (ignora acentos e maiúsculas) |
| `categoria` | ID da categoria |
| `promo=1` | Somente produtos em promoção |
| `disponivel` | `sim` ou `nao` |
| `destaque=1` | Somente destaques (disponíveis com etiqueta) |
| `pagina` | Página (padrão `1`) |
| `limite` | Itens por página (padrão `8`, máximo `50`) |

Exemplo: `GET /api/produtos?q=torta&pagina=1&limite=8`. A resposta traz
`{ data, page, limit, total, totalPages }`.

## Validações e regras de negócio (backend)

| Campo | Regra |
|---|---|
| Produto: nome | Obrigatório, 3 a 80 caracteres, **único** (409 se repetido) |
| Produto: descrição | Obrigatória, 10 a 300 caracteres |
| Produto: preço | Obrigatório, maior que zero, até R$ 9.999,99 |
| Produto: preço promocional | Opcional; maior que zero e **menor que o preço** |
| Produto: categoria | Obrigatória e precisa existir |
| Produto: etiqueta | `Novidade`, `Mais pedido`, `Destaque` ou vazio |
| Produto: imagem | Opcional; JPG, PNG ou WebP (ou link http/https) |
| Categoria: nome | Obrigatório, 2 a 60 caracteres, **único** (409 se repetido) |
| Usuário: nome | Obrigatório, mínimo de 2 caracteres |
| Usuário: e-mail | Obrigatório, formato válido, **único** (409 se repetido) |
| Usuário: senha | Obrigatória, 6 a 72 caracteres |

Outras regras:
- **Não é possível excluir uma categoria que possui produtos** (409).
- O **perfil nunca vem do formulário**: todo cadastro é `cliente`; o admin é criado pelo seed.
- Promoções: só valem quando o preço promocional é maior que zero e menor que o preço.

## Segurança

- Senhas guardadas com **hash (bcrypt)**; nunca são devolvidas pela API.
- Autenticação com **token JWT** (cabeçalho `Authorization: Bearer <token>`).
- Autorização por perfil no **servidor** (middlewares `authenticate` e `authorize`).
- Variáveis sensíveis em `.env`, **fora do repositório** (apenas `.env.example`).
- CORS restrito ao endereço do frontend (`CLIENT_URL`).

## Frontend

| Rota | Página | Acesso |
|---|---|---|
| `/` | Página inicial | Pública |
| `/produtos` | Catálogo (busca, categoria, promoções, paginação) | Pública |
| `/produto/:id` | Detalhes do produto | Pública |
| `/promocoes` | Promoções | Pública |
| `/login` | Login | Pública |
| `/cadastro` | Criar conta | Pública |
| `/acesso-negado` | Aviso de acesso negado | Pública |
| `/admin` | Dashboard (indicadores vindos do banco) | Admin |
| `/admin/produtos` | Lista de produtos (filtros e paginação) | Admin |
| `/admin/produtos/novo` e `/admin/produtos/:id/editar` | Formulário de produto | Admin |
| `/admin/categorias` | Lista de categorias | Admin |
| `/admin/categorias/nova` e `/admin/categorias/:id/editar` | Formulário de categoria | Admin |
| `/admin/configuracoes` | Logomarca, banner e ícone da aba | Admin |
| `*` | Página 404 | Pública |

- **Estados:** carregamento, erro (com "Tentar novamente") e lista vazia em todas as telas.

- **Erros da API** (400, 401, 409) são mostrados em cada campo dos formulários.
- **Acessibilidade e responsividade:** HTML semântico, navegação por teclado, foco visível,
  rótulos nos campos, layout mobile first com barra de navegação inferior no celular.
- O frontend da Fase 1 (catálogo, painel e identidade visual) foi mantido e agora usa a API.

## Loja online: carrinho, pedidos e entrega por bairro

Além dos requisitos da entrega, a loja já funciona como e-commerce simples:

- **Carrinho** (`/carrinho`) e **finalização** (`/finalizar-compra`): nome, telefone, endereço e bairro. A **taxa de entrega** é calculada pelo servidor, de acordo com o bairro cadastrado.
- **Pagamento manual:** Pix, cartão de crédito ou dinheiro na entrega. Cada opção abre um pop-up com o botão do **WhatsApp** da loja (mensagem pronta com o pedido) e, no Pix, a chave para copiar.
- **Número do pedido** sequencial (1, 2, 3...), gerado pelo servidor.
- **Painel admin:** telas de **Pedidos** (com status), **Bairros e taxas** e **Dados da loja** (WhatsApp e chave Pix).
- Rotas da API extras: `GET/POST/PUT/DELETE /api/bairros`, `POST /api/pedidos` (visitante ou cliente logado), `GET /api/pedidos` e `PATCH /api/pedidos/:id/status` (admin), `GET /api/pedidos/meus` (cliente logado), `GET/PUT /api/loja`.

## Limitações e próximos passos

- A logomarca, o banner e o ícone enviados em **Imagens** ficam no navegador (`localStorage`); sem eles, valem as imagens padrão em `frontend/public/images`.
- As fotos dos produtos são cortadas em formato quadrado e guardadas no próprio documento do MongoDB (reduzidas no navegador).
- O pagamento é **manual** (combinado pelo WhatsApp): não há pagamento automático nem deploy nesta versão.
- Próximos passos: pagamento automático, publicação (deploy) da API e do site, upload de imagens em armazenamento externo e notificação de novos pedidos.

## Histórico

O desenvolvimento foi feito em etapas, com commits a cada marco: frontend da Fase 1,
separação em `frontend` e `backend`, servidor e conexão com o MongoDB, modelos e seed,
autenticação JWT com perfis, API de categorias e produtos com Swagger, e integração do
frontend com a API. O histórico completo está na aba **Commits** do repositório.