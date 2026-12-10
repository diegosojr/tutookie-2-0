import { NavLink } from 'react-router'
import { useAuth } from '../hooks/useAuth.js'
import { useCart } from '../hooks/useCart.js'

function MobileTabBar() {
  const { user } = useAuth()
  const { count } = useCart()

  return (
    <nav className="tabbar" aria-label="Navegação inferior">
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
        <li>
          <NavLink to="/login">{user ? 'Conta' : 'Entrar'}</NavLink>
        </li>
      </ul>
    </nav>
  )
}

export default MobileTabBar