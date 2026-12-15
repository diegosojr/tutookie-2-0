import { NavLink } from 'react-router'
import { useAuth } from '../hooks/useAuth.js'
import { useCart } from '../hooks/useCart.js'

// Cabeçalho (somente tablet e computador): menu centralizado.
// No celular, o menu fica na barra inferior (MobileTabBar).
function Header() {
  const { user } = useAuth()
  const { count } = useCart()

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <nav className="main-nav" aria-label="Navegação principal">
          <ul>
            <li>
              <NavLink to="/" end>
                Início
              </NavLink>
            </li>
            <li>
              <NavLink to="/produtos">Produtos</NavLink>
            </li>
            <li>
              <NavLink to="/promocoes">Promoções</NavLink>
            </li>
            <li>
              <NavLink to="/carrinho">
                Carrinho
                {count > 0 && (
                  <>
                    <span className="cart-badge" aria-hidden="true">
                      {count}
                    </span>
                    <span className="visually-hidden">
                      ({count} {count === 1 ? 'item' : 'itens'})
                    </span>
                  </>
                )}
              </NavLink>
            </li>
            {user && (
              <li>
                <NavLink to="/meus-pedidos">Meus pedidos</NavLink>
              </li>
            )}
            {user?.perfil === 'admin' && (
              <li>
                <NavLink to="/admin">Painel</NavLink>
              </li>
            )}
            <li>
              <NavLink to="/login">{user ? 'Minha conta' : 'Entrar'}</NavLink>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  )
}

export default Header