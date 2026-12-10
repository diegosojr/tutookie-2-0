import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../../hooks/useAuth.js'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { getProductStats } from '../../services/productService.js'
import { getNewOrdersCount } from '../../services/adminService.js'
import { getDemoFlags, setDemoFlag } from '../../services/demoFlags.js'
import StatusMessage from '../../components/StatusMessage.jsx'

// Caixinhas para simular erro e lista vazia na apresentação.
function DemoTools() {
  const [flags, setFlags] = useState(() => getDemoFlags())

  function toggle(name, value) {
    setDemoFlag(name, value)
    setFlags(getDemoFlags())
  }

  return (
    <section className="admin-card" aria-labelledby="demo-title">
      <h2 id="demo-title">Ferramentas de demonstração</h2>
      <p>
        Use na apresentação para mostrar os estados de erro e de lista vazia. A
        alteração vale na próxima vez que os dados forem carregados (recarregue
        a página ou use &quot;Tentar novamente&quot;).
      </p>

      <div className="field field--check">
        <input
          id="demo-error"
          type="checkbox"
          checked={flags.error}
          onChange={(event) => toggle('error', event.target.checked)}
        />
        <label htmlFor="demo-error">Simular erro de carregamento</label>
      </div>

      <div className="field field--check">
        <input
          id="demo-empty"
          type="checkbox"
          checked={flags.empty}
          onChange={(event) => toggle('empty', event.target.checked)}
        />
        <label htmlFor="demo-empty">Simular lista de produtos vazia</label>
      </div>
    </section>
  )
}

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
        <Link to="/admin/bairros" className="btn btn--secondary">
          Bairros e taxas
        </Link>
        <Link to="/admin/produtos/novo" className="btn btn--secondary">
          Cadastrar produto
        </Link>
      </div>

      <DemoTools />
    </>
  )
}

export default AdminDashboardPage