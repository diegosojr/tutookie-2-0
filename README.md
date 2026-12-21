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

Usuário (perfil: admin ou cliente) 1 ────< N Pedido (ou pedido de visitante)
Cupom (vale para o site todo, para categorias ou para produtos escolhidos)
```

| Entidade | Campos |
|---|---|
| **Categoria** | `nome` (único), `descricao`, `ordem` (posição na loja) |
| **Produto** | `nome` (único), `descricao`, `preco`, `precoPromocional`, `imagem`, `categoria` (referência), `etiqueta`, `disponivel`, `porEncomenda`, `antecedenciaHoras`, `ordem` (posição na loja), `combo` (só nos combos: `quantidade`, `maxPorSabor` e `produtos`), `complementos` (grupos de tamanhos, que definem o preço, ou de adicionais, que somam a ele) |
| **Usuário** | `nome`, `email` (único), `senha` (guardada com hash), `perfil` |
| **Pedido** | `numero` (sequencial), `usuario`, `cliente`, `tipoEntrega`, `endereco` (com `referencia`), `itens` (com `escolhas` nos combos e `complementos` nos produtos), `subtotal`, `cupom`, `desconto`, `taxaEntrega`, `total`, `pagamento`, `trocoPara`, `pago`, `valorPago` (pagamento em parte), `status`, `agendamento`, `observacao`, `edicoes` |
| **Cupom** | `codigo` (único), `tipo`, `valor`, `escopo`, `categorias`, `produtos`, `pedidoMinimo`, `validoAte`, `limiteUsos`, `usos`, `ativo` |
| **Bairro** | `nome` (único), `taxa`, `ativo` |
| **Loja** | `whatsapp`, `pixChave`, `pixNome`, `horarios` (7 dias), `fechadaTemporariamente`, `retiradaAtiva`, `retiradaEndereco`, `retiradaReferencia` |
| **Imagens da loja** | `logo`, `banner`, `favicon` |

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
│   │   ├── controllers/    regras de cada rota (auth, produtos, pedidos, cupons, loja...)
│   │   ├── docs/           documentação Swagger (OpenAPI)
│   │   ├── middlewares/    authenticate (401), authorize (403), errorHandler (400/409...)
│   │   ├── models/         Category, Product, User, Order, Coupon, Neighborhood, Store... (Mongoose)
│   │   ├── routes/         uma por recurso (authRoutes, orderRoutes, couponRoutes...)
│   │   ├── utils/          funções de apoio (agendamento, cupom, filtros, planilha...)
│   │   ├── app.js          configuração do Express
│   │   ├── seed.js         dados iniciais
│   │   └── server.js       inicialização
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/images/      logomarca, banner e ícone padrão
│   ├── src/
│   │   ├── components/     Header, CategoryNav, ProductCard, ProductForm, Pagination...
│   │   ├── contexts/       login, carrinho e dados da loja (Context API)
│   │   ├── hooks/          useAuth, useCart, useStore, useAsyncData...
│   │   ├── layouts/        PublicLayout, AdminLayout
│   │   ├── pages/          public/ e admin/
│   │   ├── routes/         ProtectedRoute
│   │   ├── services/       api, authService, productService (chamadas à API)
│   │   ├── styles/ e utils/
│   │   ├── App.jsx e main.jsx
│   ├── .env.example
│   └── package.json
├── ferramentas/            scripts do atalho do painel e do backup diário
├── package.json e server.cjs   usados só na publicação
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
| `MONGODB_DB` | Opcional: nome do banco (padrão `tutookie`; a loja publicada usa `tutookie_producao`) |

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

Essas senhas são públicas: **troque a do administrador** em **Senha**, no painel, antes de
usar a loja de verdade. O painel mostra um aviso enquanto ela não for trocada.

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
| `PUT /auth/senha` | Logado | Troca a senha e encerra os logins nos outros aparelhos |
| `GET /categorias` | Público | Lista categorias (com total de produtos) |
| `GET /categorias/:id` | Público | Detalha uma categoria |
| `POST /categorias` | Admin | Cria categoria |
| `PUT /categorias/ordem` e `PUT /produtos/ordem` | Admin | Muda a ordem em que aparecem na loja (`{ ids }`) |
| `PUT /categorias/:id` | Admin | Edita categoria |
| `DELETE /categorias/:id` | Admin | Exclui categoria (bloqueado se tiver produtos) |
| `GET /produtos` | Público | Lista produtos com filtros e paginação |
| `GET /produtos/:id` | Público | Detalha um produto |
| `POST /produtos` | Admin | Cria produto |
| `PUT /produtos/:id` | Admin | Edita produto |
| `DELETE /produtos/:id` | Admin | Exclui produto |
| `GET /bairros` | Público | Lista bairros e taxas de entrega |
| `POST`, `PUT` e `DELETE /bairros` | Admin | Gerencia os bairros |
| `POST /pedidos` | Público | Cria um pedido (visitante ou cliente logado) |
| `POST /pedidos/manual` | Admin | Cria um pedido pelo painel (WhatsApp, balcão) |
| `PUT /pedidos/:id` | Admin | Edita os itens, os dados e os valores de um pedido |
| `GET /pedidos/meus` | Logado | Histórico do cliente, com paginação |
| `GET /pedidos/:id` | Dono ou admin | Detalha um pedido |
| `GET /pedidos` | Admin | Lista pedidos com filtros, totais e paginação |
| `GET /pedidos/exportar` | Admin | Baixa os pedidos filtrados em planilha CSV |
| `GET /pedidos/alertas` | Admin | Pedidos novos e fila de impressão |
| `PATCH /pedidos/:id/status` | Admin | Muda o status do pedido (sair de `novo` é aceitar ou recusar) |
| `PATCH /pedidos/:id/pagamento` | Admin | Marca o pedido como pago ou a pagar |
| `POST /pedidos/:id/imprimir` | Admin | Retira o pedido da fila de impressão para imprimir |
| `POST /cupons/validar` | Público | Confere um cupom e calcula o desconto |
| `GET`, `POST`, `PUT` e `DELETE /cupons` | Admin | Gerencia os cupons |
| `GET /loja` | Público | WhatsApp, chave Pix, retirada e horário de funcionamento |
| `PUT /loja` | Admin | Altera os dados e o horário da loja |
| `GET /loja/imagens` | Público | Logomarca, banner e ícone da aba |
| `PUT /loja/imagens` | Admin | Altera as imagens da loja |

### Autorização por perfil

| Ação | Visitante | Cliente | Admin |
|---|---|---|---|
| Consultar categorias e produtos | ✅ | ✅ | ✅ |
| Criar, editar e excluir categorias e produtos | ❌ 401 | ❌ 403 | ✅ |

### Códigos de resposta

`200` OK · `201` criado · `204` excluído · `400` dados inválidos · `401` sem login ou
token inválido · `403` sem permissão · `404` não encontrado · `409` conflito
(nome ou e-mail repetido; categoria com produtos; pedido já respondido em outro aparelho) ·
`413` requisição grande demais · `429` muitas tentativas de login.

Os erros seguem o formato `{ "message": "...", "errors": { "campo": "mensagem" } }`.

### Filtros e paginação (`GET /api/produtos`)

| Parâmetro | Descrição |
|---|---|
| `q` | Busca no nome e na descrição (ignora acentos e maiúsculas) |
| `categoria` | ID da categoria |
| `promo=1` | Somente produtos em promoção |
| `disponivel` | `sim` ou `nao` |
| `destaque=1` | Somente destaques (disponíveis com etiqueta) |
| `tipo` | `combo` ou `simples` |
| `pagina` | Página (padrão `1`) |
| `limite` | Itens por página (padrão `8`, máximo `50`) |
| `resumo=1` | Não envia as imagens (resposta mais leve) |

Exemplo: `GET /api/produtos?q=torta&pagina=1&limite=8`. A resposta traz
`{ data, page, limit, total, totalPages }`.

### Filtros dos pedidos (`GET /api/pedidos` e `GET /api/pedidos/exportar`)

| Parâmetro | Descrição |
|---|---|
| `q` | Nome do cliente, telefone ou número do pedido |
| `status` | `novo`, `confirmado`, `em_preparo`, `saiu_para_entrega`, `entregue` ou `cancelado` |
| `pagamento` | `pix`, `cartao` ou `dinheiro` |
| `tipoEntrega` | `entrega` ou `retirada` |
| `bairro` | Nome do bairro |
| `categoria` | ID da categoria: pedidos com pelo menos um produto dela |
| `periodo` | `pedido` (data da compra, padrão) ou `entrega` (data agendada) |
| `de` e `ate` | Datas no formato `AAAA-MM-DD` |

A listagem também devolve `resumo`, com o total vendido, o valor médio, os descontos e
as taxas de **todos** os pedidos filtrados. Pedidos cancelados não entram nos valores.
Com `categoria`, `resumo.categoria` traz quanto e quantos itens foram vendidos só dela.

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
| Produto: antecedência | De 1 a 720 horas; obrigatória se for sob encomenda |
| Combo | De 2 a 100 itens; limite por sabor opcional; só aceita produtos comuns, em número suficiente para o limite |
| Categoria: nome | Obrigatório, 2 a 60 caracteres, **único** (409 se repetido) |
| Usuário: nome | Obrigatório, mínimo de 2 caracteres |
| Usuário: e-mail | Obrigatório, formato válido, **único** (409 se repetido) |
| Usuário: senha | Obrigatória, 6 a 72 caracteres no cadastro; mínimo de 8 ao trocar |
| Pedido: entrega | Rua, número, bairro e **ponto de referência** obrigatórios (não se aplicam à retirada) |
| Pedido: troco | Opcional, só em dinheiro; não pode ser menor que o total |
| Cupom: nome | Obrigatório, 3 a 20 letras sem acento, números, `-` ou `_`, **único** (409 se repetido) |
| Cupom: desconto | Porcentagem até 100 ou valor em reais; não se aplica a frete grátis |
| Loja: horários | 7 dias; fechar às `00:00` = meia-noite; fechar antes da hora de abrir = madrugada do dia seguinte (sexta das 14:00 às 02:00); até 3 horários no mesmo dia, sem um invadir o outro |
| Loja: retirada | Endereço obrigatório quando a retirada está ativa |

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
- **Bloqueio de tentativas de login:** 5 senhas erradas para a mesma conta bloqueiam novas tentativas por 15 minutos.
- Trocar a senha **encerra os logins** abertos nos outros aparelhos.
- Na loja publicada, há limite de pedidos e cadastros seguidos do mesmo endereço, e o Swagger fica desligado.

## Frontend

| Rota | Página | Acesso |
|---|---|---|
| `/` | Página inicial | Pública |
| `/produtos` | Catálogo (busca, categoria, promoções, paginação) | Pública |
| `/produto/:id` | Detalhes do produto | Pública |
| `/promocoes` | Promoções | Pública |
| `/carrinho` | Carrinho | Pública |
| `/finalizar-compra` | Dados, agendamento, cupom e pagamento | Pública |
| `/pedido-realizado` | Resumo do pedido e envio pelo WhatsApp | Pública |
| `/meus-pedidos` e `/meus-pedidos/:id` | Histórico e detalhes dos pedidos do cliente | Logado |
| `/login` | Login | Pública |
| `/cadastro` | Criar conta | Pública |
| `/alterar-senha` e `/admin/senha` | Troca de senha | Logado |
| `/privacidade` | Política de privacidade | Pública |
| `/acesso-negado` | Aviso de acesso negado | Pública |
| `/admin` | Dashboard (indicadores vindos do banco) | Admin |
| `/admin/produtos` | Lista de produtos (filtros e paginação) | Admin |
| `/admin/produtos/novo` e `/admin/produtos/:id/editar` | Formulário de produto | Admin |
| `/admin/combos`, `/admin/combos/novo` e `/admin/combos/:id/editar` | Combos | Admin |
| `/admin/categorias` | Lista de categorias | Admin |
| `/admin/categorias/nova` e `/admin/categorias/:id/editar` | Formulário de categoria | Admin |
| `/admin/pedidos` e `/admin/pedidos/:id` | Histórico, filtros, totais, planilha e status | Admin |
| `/admin/cupons`, `/admin/cupons/novo` e `/admin/cupons/:id/editar` | Cupons de desconto | Admin |
| `/admin/bairros`, `/admin/bairros/novo` e `/admin/bairros/:id/editar` | Bairros e taxas de entrega | Admin |
| `/admin/horarios` | Horário de funcionamento | Admin |
| `/admin/loja` | WhatsApp, chave Pix e retirada no local | Admin |
| `/admin/pedidos/novo` e `/admin/pedidos/:id/editar` | Pedido manual e edição do pedido | Admin |
| `/admin/impressora` | Impressão automática e som dos pedidos | Admin |
| `/admin/configuracoes` | Logomarca, banner e ícone da aba | Admin |
| `*` | Página 404 | Pública |

- **Estados:** carregamento, erro (com "Tentar novamente") e lista vazia em todas as telas.

- **Erros da API** (400, 401, 409) são mostrados em cada campo dos formulários.
- **Acessibilidade e responsividade:** HTML semântico, navegação por teclado, foco visível,
  rótulos nos campos, layout mobile first com barra de navegação inferior no celular.
- O frontend da Fase 1 (catálogo, painel e identidade visual) foi mantido e agora usa a API.

## Loja online: carrinho, pedidos e entrega por bairro

Além dos requisitos da entrega, a loja já funciona como e-commerce simples:

- **Carrinho** (`/carrinho`) e **finalização** (`/finalizar-compra`): nome, telefone e a escolha entre **entrega** (endereço, bairro e ponto de referência) ou **retirada no local**, sem taxa. A **taxa de entrega** é calculada pelo servidor, de acordo com o bairro cadastrado; o cliente só vê o valor no resumo, depois de escolher o bairro.
- **Pagamento manual:** Pix via WhatsApp, cartão via WhatsApp ou dinheiro (com troco). Cada opção abre um pop-up com o botão do **WhatsApp** da loja (mensagem pronta com o pedido) e, no Pix, a chave para copiar.
- **Número do pedido** sequencial (1, 2, 3...), gerado pelo servidor.
- **Meus pedidos:** o cliente logado acompanha o status e vê o histórico das suas compras.
- **Painel admin:** telas de **Pedidos**, **Combos**, **Cupons**, **Bairros e taxas**, **Horários**, **Dados da loja** (WhatsApp, chave Pix e retirada), **Impressora**, **Senha** e **Imagens**.

### Pedidos novos: som, aceite e impressão

- Quando chega um pedido, o painel mostra um aviso em qualquer tela e **toca até ele ser aceito ou recusado**.
- **Aceitar** confirma o pedido e o envia para a impressora. **Recusar** cancela e oferece avisar o cliente pelo WhatsApp.
- No **Pix**, confira o comprovante antes: ao aceitar, o pedido fica como **pago**. Cartão e dinheiro ficam **a pagar** até o admin marcar.
- O cupom tem logomarca, número, data, agendamento, cliente, quantos pedidos ele já fez, endereço com referência ou "RETIRAR NO LOCAL", itens, valores e pagamento. Dá para reimprimir na tela do pedido.

**Para imprimir sozinho** (no computador ligado à impressora):

1. No Windows, deixe a impressora desejada como **padrão**. Serve qualquer uma que já imprima por ele; para trocar, mude a padrão.
2. Na pasta do projeto, com a janela do painel fechada, crie o atalho **Painel Tutookie** na área de trabalho (precisa do Google Chrome):

   ```powershell
   powershell -ExecutionPolicy Bypass -File ferramentas/criar-atalho-painel.ps1
   ```

3. Abra o painel pelo atalho, entre com a conta de admin e, em **Impressora**, marque **Este computador imprime os pedidos aceitos**, escolha a largura do papel e use **Imprimir teste**. Se saírem símbolos estranhos no começo do cupom (acontece em impressoras portáteis), aumente a **Proteção no começo do cupom**.

No iPhone, entre no painel pelo Safari e use **Compartilhar → Adicionar à Tela de Início**: o painel ganha um ícone e abre em tela cheia. O aviso de pedido só toca com ele aberto na tela.

O script também desliga o rodapé do Chrome no painel, que fazia a impressora puxar papel em branco. O painel precisa ficar aberto (pode estar minimizado). Sem o atalho também funciona, mas o navegador pede confirmação a cada impressão, e é preciso desmarcar **Cabeçalhos e rodapés** nessa janela. Depois de publicar o site, rode o script com `-Url "https://endereco-do-site/admin"`.

### Combos

- Em **Combos**, o admin define foto, nome, preço fixo, quantos itens o cliente escolhe, quantos podem ser do mesmo sabor e quais produtos participam.
- O cliente monta o combo na página do produto, com as fotos já cadastradas. Sabores indisponíveis não aparecem.
- Produtos novos **não entram sozinhos** nos combos: é preciso marcá-los.

### Agendamento e produtos sob encomenda

- O cliente pode receber assim que possível ou **agendar** data e horário, de 30 em 30 minutos, com até 120 dias de antecedência.
- Um produto **sob encomenda** só pode ser comprado com agendamento, respeitando a antecedência mínima definida no cadastro. Com vários no carrinho, vale a maior.

### Horário de funcionamento

- Em **Horários**, o admin define para cada dia da semana se a loja abre e das quantas às quantas horas, com até 3 horários no mesmo dia (das 09:00 às 12:00 e das 14:00 às 22:00). Também dá para **fechar temporariamente**, sem mudar os horários.
- O cliente vê no topo do site se a loja está aberta (e até que horas) ou fechada (e quando abre). A semana completa fica no rodapé.
- Com a loja **fechada**, só é possível comprar com entrega agendada. Os horários de agendamento seguem o funcionamento de cada dia.

### Cupons

- **Tipos:** porcentagem, valor em reais ou **frete grátis** (zera a taxa de entrega).
- **Onde vale:** no site todo, em categorias ou em produtos específicos. Em produto em promoção, o desconto é sobre o preço promocional.
- **Opções:** ativar e desativar, pedido mínimo, validade e limite total de usos.
- Cada pedido aceita **um** cupom. O servidor confere e calcula o desconto, que nunca passa do valor dos produtos. Cancelar um pedido devolve o uso do cupom.

### Pedido manual e edição

- **Novo pedido**, na tela Pedidos, cadastra uma venda feita fora do site. Só o nome e os produtos são obrigatórios: telefone, endereço e data são opcionais, e não valem o horário da loja nem a antecedência. Não toca o aviso de pedido novo.
- **Editar pedido**, na tela do pedido, muda quantidades, produtos, dados, entrega, desconto e pagamento. Itens antigos mantêm o preço da época; itens novos entram com o preço atual. Pedido cancelado não pode ser editado.
- Se o cliente já tinha pago e o total aumentou, o pedido mostra **quanto falta receber**, também no cupom impresso e na planilha.
- O desconto de cupom não é recalculado na edição: ajuste o valor se precisar.
- Se dois aparelhos editarem o mesmo pedido, só a primeira edição vale; o outro recebe um aviso.

### Relatório de pedidos

- Filtros por período (compra ou entrega agendada), status, pagamento, entrega ou retirada, bairro, categoria do produto (Natal, Páscoa...) e cliente, com atalhos como "Entregas agendadas para hoje" e "Este mês".
- Totais dos pedidos filtrados e botão para **baixar a planilha (CSV)**, que abre no Excel.

## Publicação e backup

A loja publicada usa a **Hostinger** (Node.js), no endereço `tutookiecookies.com.br`, com a
API e o site juntos em um aplicativo só. Na pasta principal, `npm run build` monta tudo e
`server.cjs` inicia. Configuração do aplicativo no painel da Hostinger:

| Campo | Valor |
|---|---|
| Framework | Outro (*Other*) |
| Versão do Node.js | 24 |
| Diretório raiz | pasta principal do repositório (`/`) |
| Comando de build | Nenhum (o `npm install` da pasta principal já monta tudo) |
| Diretório de saída | vazio |
| Arquivo de entrada | `server.cjs` |
| Variáveis de ambiente | importar `backend/.env.producao` (`MONGODB_URI` e `JWT_SECRET`) |

O banco é separado, `tutookie_producao`, no mesmo cluster do MongoDB Atlas. O banco `tutookie`
continua sendo o dos testes no computador.

Na pasta `backend`:

| Comando | O que faz |
|---|---|
| `npm run producao:preparar` | Cria o banco da loja publicada com o catálogo e as configurações atuais, sem pedidos nem usuários de teste, cadastra o administrador e gera o `backend/.env.producao` |
| `npm run backup` | Salva uma cópia completa em `Documentos\Backup Tutookie` (guarda as 30 últimas) |
| `npm run restaurar -- "arquivo" banco_novo` | Recupera uma cópia em um banco **novo**; depois, defina `MONGODB_DB` com esse nome na Hostinger |

Para fazer o backup todo dia, rode `ferramentas/agendar-backup.ps1` uma vez. O arquivo
`ultimo-backup.txt`, na pasta das cópias, mostra se o último deu certo. As cópias têm
dados de clientes: não compartilhe.

## Limitações e próximos passos

- A logomarca, o banner e o ícone enviados em **Imagens** ficam no banco de dados e aparecem para todos; sem eles, valem as imagens padrão em `frontend/public/images`.
- O limite de usos do cupom é geral: não há limite por cliente.
- As fotos dos produtos são cortadas em formato quadrado e guardadas no próprio documento do MongoDB (reduzidas no navegador).
- O som e a impressão dependem de o painel estar aberto, e a impressão automática vale para pedidos aceitos nas últimas 12 horas.
- O bloqueio de tentativas de login fica na memória da API e recomeça quando ela reinicia.
- Ainda não há recuperação de senha por e-mail nem controle de estoque.
- O pagamento é **manual** (combinado pelo WhatsApp): não há pagamento automático nesta versão.
- Próximos passos: pagamento automático e upload de imagens em armazenamento externo.

## Histórico

O desenvolvimento foi feito em etapas, com commits a cada marco: frontend da Fase 1,
separação em `frontend` e `backend`, servidor e conexão com o MongoDB, modelos e seed,
autenticação JWT com perfis, API de categorias e produtos com Swagger, e integração do
frontend com a API. O histórico completo está na aba **Commits** do repositório.