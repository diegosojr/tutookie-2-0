import { useEffect } from 'react'
import { useLocation } from 'react-router'

const SITE_NAME = 'Tutookie Cookies'

// Título da aba para cada rota. As rotas dinâmicas usam [^/]+ para
// aceitar qualquer id.
const TITLES = [
  { match: /^\/$/, title: 'Início' },
  { match: /^\/produtos$/, title: 'Produtos' },
  { match: /^\/produto\/[^/]+$/, title: 'Detalhes do produto' },
  { match: /^\/promocoes$/, title: 'Promoções' },
  { match: /^\/login$/, title: 'Entrar' },
  { match: /^\/cadastro$/, title: 'Criar conta' },
  { match: /^\/carrinho$/, title: 'Carrinho' },
  { match: /^\/finalizar-compra$/, title: 'Finalizar compra' },
  { match: /^\/pedido-realizado$/, title: 'Pedido realizado' },
  { match: /^\/meus-pedidos$/, title: 'Meus pedidos' },
  { match: /^\/meus-pedidos\/[^/]+$/, title: 'Detalhes do pedido' },
  { match: /^\/alterar-senha$/, title: 'Alterar senha' },
  { match: /^\/admin\/senha$/, title: 'Alterar senha · Admin' },
  { match: /^\/admin\/impressora$/, title: 'Impressora · Admin' },
  { match: /^\/admin\/combos$/, title: 'Combos · Admin' },
  { match: /^\/admin\/combos\/novo$/, title: 'Novo combo · Admin' },
  { match: /^\/admin\/combos\/[^/]+\/editar$/, title: 'Editar combo · Admin' },
  {
    match: /^\/admin\/(produtos|combos|categorias)\/organizar$/,
    title: 'Organizar · Admin',
  },
  { match: /^\/admin\/cupons$/, title: 'Cupons · Admin' },
  { match: /^\/admin\/cupons\/novo$/, title: 'Novo cupom · Admin' },
  { match: /^\/admin\/cupons\/[^/]+\/editar$/, title: 'Editar cupom · Admin' },
  { match: /^\/admin\/horarios$/, title: 'Horários · Admin' },
  { match: /^\/admin\/pedidos$/, title: 'Pedidos · Admin' },
  { match: /^\/admin\/pedidos\/novo$/, title: 'Novo pedido · Admin' },
  { match: /^\/admin\/pedidos\/[^/]+\/editar$/, title: 'Editar pedido · Admin' },
  { match: /^\/admin\/pedidos\/[^/]+$/, title: 'Pedido · Admin' },
  { match: /^\/admin\/bairros$/, title: 'Bairros · Admin' },
  { match: /^\/admin\/bairros\/novo$/, title: 'Novo bairro · Admin' },
  { match: /^\/admin\/bairros\/[^/]+\/editar$/, title: 'Editar bairro · Admin' },
  { match: /^\/admin\/loja$/, title: 'Dados da loja · Admin' }, 
  { match: /^\/privacidade$/, title: 'Política de privacidade' },
  { match: /^\/acesso-negado$/, title: 'Acesso negado' },
  { match: /^\/admin$/, title: 'Dashboard · Admin' },
  { match: /^\/admin\/configuracoes$/, title: 'Imagens · Admin' },
  { match: /^\/admin\/produtos$/, title: 'Produtos · Admin' },
  { match: /^\/admin\/produtos\/novo$/, title: 'Novo produto · Admin' },
  {
    match: /^\/admin\/produtos\/[^/]+\/editar$/,
    title: 'Editar produto · Admin',
  },
  { match: /^\/admin\/categorias$/, title: 'Categorias · Admin' },
  { match: /^\/admin\/categorias\/nova$/, title: 'Nova categoria · Admin' },
  {
    match: /^\/admin\/categorias\/[^/]+\/editar$/,
    title: 'Editar categoria · Admin',
  },
]

// Atualiza o título da aba sempre que a rota muda.
export function useRouteTitle() {
  const { pathname } = useLocation()

  useEffect(() => {
    const found = TITLES.find((item) => item.match.test(pathname))
    document.title = found
      ? `${found.title} | ${SITE_NAME}`
      : `Página não encontrada | ${SITE_NAME}`
  }, [pathname])
}