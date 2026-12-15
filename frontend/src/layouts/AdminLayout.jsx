import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { useAuth } from '../hooks/useAuth.js'
import { usePanelApp } from '../hooks/usePanelApp.js'

function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  usePanelApp()

  function handleLogout() {
    logout()
    navigate('/')
  }

  return (
    <div className="admin">
      <a className="skip-link" href="#conteudo-admin">
        Pular para o conteúdo
      </a>

      <header className="admin__bar">
        <div className="container admin__bar-inner">
          <p className="admin__title">Tutookie · Painel administrativo</p>

          <nav aria-label="Navegação do painel">
            <ul className="admin__nav">
              <li>
                <NavLink to="/admin" end>
                  Dashboard
                </NavLink>
              </li>
              <li>
                <NavLink to="/admin/pedidos">Pedidos</NavLink>
              </li>
              <li>
                <NavLink to="/admin/produtos">Produtos</NavLink>
              </li>
              <li>
                <NavLink to="/admin/combos">Combos</NavLink>
              </li>
              <li>
                <NavLink to="/admin/categorias">Categorias</NavLink>
              </li>
              <li>
                <NavLink to="/admin/cupons">Cupons</NavLink>
              </li>
              <li>
                <NavLink to="/admin/bairros">Bairros</NavLink>
              </li>
              <li>
                <NavLink to="/admin/horarios">Horários</NavLink>
              </li>
              <li>
                <NavLink to="/admin/loja">Dados da loja</NavLink>
              </li>
              <li>
                <NavLink to="/admin/impressora">Impressora</NavLink>
              </li>
              <li>
                <NavLink to="/admin/senha">Senha</NavLink>
              </li>
              <li>
                <NavLink to="/admin/configuracoes">Imagens</NavLink>
              </li>
              <li>
                <Link to="/">Ver loja</Link>
              </li>
            </ul>
          </nav>

          <div className="admin__user">
            <span>{user.nome}</span>
            <button
              type="button"
              className="btn btn--light"
              onClick={handleLogout}
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main id="conteudo-admin" className="container admin__main" tabIndex={-1}>
        {user.trocarSenha && (
          <p className="form-alert" role="alert">
            Você está usando a senha de teste, que é pública.{' '}
            <Link to="/admin/senha">Troque a senha agora</Link>.
          </p>
        )}
        <Outlet />
      </main>
    </div>
  )
}

export default AdminLayout