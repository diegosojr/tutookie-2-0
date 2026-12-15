import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { listCategories, deleteCategory } from '../../services/productService.js'
import StatusMessage from '../../components/StatusMessage.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'

function AdminCategoriesPage() {
  const location = useLocation()
  const categories = useAsyncData(listCategories)

  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [feedback, setFeedback] = useState(
    () => location.state?.feedback ?? null,
  )

  async function confirmDelete() {
    setDeleting(true)
    try {
      await deleteCategory(toDelete.id)
      setFeedback({
        type: 'success',
        text: `Categoria "${toDelete.nome}" excluída.`,
      })
      categories.reload()
    } catch (error) {
      // Ex.: 409 quando a categoria ainda tem produtos
      setFeedback({ type: 'error', text: error.message })
    } finally {
      setDeleting(false)
      setToDelete(null)
    }
  }

  let content

  if (categories.status === 'loading') {
    content = <StatusMessage type="loading" title="Carregando categorias..." />
  } else if (categories.status === 'error') {
    content = (
      <StatusMessage
        type="error"
        title="Não foi possível carregar as categorias"
        message={categories.error.message}
        onRetry={categories.reload}
      />
    )
  } else if (categories.data.length === 0) {
    content = (
      <StatusMessage
        type="empty"
        title="Nenhuma categoria cadastrada"
        message="Cadastre a primeira categoria da loja."
      >
        <Link to="/admin/categorias/nova" className="btn">
          Cadastrar categoria
        </Link>
      </StatusMessage>
    )
  } else {
    content = (
      <div
        className="table-wrap"
        role="region"
        aria-label="Tabela de categorias"
        tabIndex={0}
      >
        <table className="admin-table">
          <caption className="visually-hidden">
            Lista de categorias cadastradas
          </caption>
          <thead>
            <tr>
              <th scope="col">Nome</th>
              <th scope="col">Descrição</th>
              <th scope="col">Produtos</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            {categories.data.map((category) => (
              <tr key={category.id}>
                <th scope="row" className="admin-table__name">
                  {category.nome}
                </th>
                <td>{category.descricao || '—'}</td>
                <td>{category.totalProdutos}</td>
                <td>
                  <div className="admin-table__actions">
                    <Link
                      to={`/admin/categorias/${category.id}/editar`}
                      className="btn btn--secondary btn--small"
                      aria-label={`Editar ${category.nome}`}
                    >
                      Editar
                    </Link>
                    <button
                      type="button"
                      className="btn btn--danger btn--small"
                      aria-label={`Excluir ${category.nome}`}
                      onClick={() => {
                        setFeedback(null)
                        setToDelete(category)
                      }}
                    >
                      Excluir
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <>
      <div className="page-actions">
        <h1>Categorias</h1>
        <div className="page-actions__buttons">
          <Link to="/admin/categorias/organizar" className="btn btn--secondary">
            Mudar a ordem
          </Link>
          <Link to="/admin/categorias/nova" className="btn">
            Nova categoria
          </Link>
        </div>
      </div>

      {feedback && (
        <p
          className={`form-alert${feedback.type === 'success' ? ' form-alert--success' : ''}`}
          role={feedback.type === 'success' ? 'status' : 'alert'}
        >
          {feedback.text}
        </p>
      )}

      {content}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Excluir categoria?"
        message={
          toDelete
            ? `Tem certeza de que deseja excluir "${toDelete.nome}"? Categorias que possuem produtos não podem ser excluídas.`
            : ''
        }
        confirmLabel="Sim, excluir"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  )
}

export default AdminCategoriesPage