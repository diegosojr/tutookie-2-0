import { Link } from 'react-router'
import { useAuth } from '../../hooks/useAuth.js'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { getProductStats } from '../../services/productService.js'
import { getNewOrdersCount } from '../../services/adminService.js'
import StatusMessage from '../../components/StatusMessage.jsx'

function AdminDashboardPage() {
  const { user } = useAuth()
  const stats = useAsyncData(getProductStats)
  const newOrders = useAsyncData(getNewOrdersCount)

  let indicators

  if (stats.status === 'loading') {
    indicators = (
      <StatusMessage type="loading" title="Carregando indicadores..." />
    )
  } else if (stats.status === 'error') {
    indicators = (
      <StatusMessage
        type="error"
        title="Não foi possível carregar os indicadores"
        message={stats.error.message}
        onRetry={stats.reload}
      />
    )
  } else {
    const items = [
      { label: 'Total de produtos', value: stats.data.total },
      { label: 'Produtos disponíveis', value: stats.data.available },
      { label: 'Produtos em promoção', value: stats.data.onSale },
      { label: 'Total de categorias', value: stats.data.categories },
    ]

    // O indicador de pedidos só aparece quando conseguiu carregar
    if (newOrders.status === 'success') {
      items.unshift({ label: 'Pedidos novos', value: newOrders.data })
    }

    indicators = (
      <ul className="stats">
        {items.map((item) => (
          <li key={item.label} className="stat">
            <span className="stat__value">{item.value}</span>
            <span className="stat__label">{item.label}</span>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <>
      <h1>Dashboard</h1>
      <p>
        Bem-vindo(a), <strong>{user.nome}</strong>. Estes indicadores vêm do
        banco de dados.
      </p>

      {indicators}

      <div className="admin__shortcuts">
        <Link to="/admin/pedidos" className="btn">
          Ver pedidos
        </Link>
        <Link to="/admin/produtos" className="btn btn--secondary">
          Gerenciar produtos
        </Link>
        <Link to="/admin/categorias" className="btn btn--secondary">
          Gerenciar categorias
        </Link>
        <Link to="/admin/cupons" className="btn btn--secondary">
          Cupons
        </Link>
        <Link to="/admin/horarios" className="btn btn--secondary">
          Horário de funcionamento
        </Link>
        <Link to="/admin/bairros" className="btn btn--secondary">
          Bairros e taxas
        </Link>
        <Link to="/admin/produtos/novo" className="btn btn--secondary">
          Cadastrar produto
        </Link>
      </div>
    </>
  )
}

export default AdminDashboardPage