import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { listNeighborhoods } from '../../services/orderService.js'
import {
  createNeighborhood,
  updateNeighborhood,
  deleteNeighborhood,
} from '../../services/adminService.js'
import { formatPrice } from '../../utils/format.js'
import { normalizeText } from '../../utils/text.js'
import StatusMessage from '../../components/StatusMessage.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'

// Lê o texto colado: um bairro por linha, no formato "Nome;taxa".
function parseBulk(text) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [nome = '', taxa = ''] = line.split(';')
      return { nome: nome.trim(), taxa: taxa.trim() }
    })
}

function AdminNeighborhoodsPage() {
  const location = useLocation()
  const neighborhoods = useAsyncData(listNeighborhoods)

  const [search, setSearch] = useState('')
  const [feedback, setFeedback] = useState(
    () => location.state?.feedback ?? null,
  )
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const [bulkText, setBulkText] = useState('')
  const [bulkBusy, setBulkBusy] = useState(false)
  const [bulkResult, setBulkResult] = useState(null)

  async function confirmDelete() {
    setDeleting(true)
    try {
      await deleteNeighborhood(toDelete.id)
      setFeedback({ type: 'success', text: `Bairro "${toDelete.nome}" excluído.` })
      neighborhoods.reload()
    } catch (error) {
      setFeedback({ type: 'error', text: error.message })
    } finally {
      setDeleting(false)
      setToDelete(null)
    }
  }

  async function handleToggle(neighborhood) {
    setFeedback(null)
    try {
      await updateNeighborhood(neighborhood.id, { ativo: !neighborhood.ativo })
      setFeedback({
        type: 'success',
        text: `Bairro "${neighborhood.nome}" ${neighborhood.ativo ? 'desativado' : 'ativado'}.`,
      })
      neighborhoods.reload()
    } catch (error) {
      setFeedback({ type: 'error', text: error.message })
    }
  }

  // Cadastra vários bairros de uma vez (um pedido à API por linha)
  async function handleBulk(event) {
    event.preventDefault()
    const rows = parseBulk(bulkText)

    if (rows.length === 0) {
      setBulkResult({ type: 'error', text: 'Digite pelo menos um bairro.' })
      return
    }

    setBulkBusy(true)
    setBulkResult(null)

    let created = 0
    const failed = []

    for (const row of rows) {
      try {
        await createNeighborhood({ nome: row.nome, taxa: row.taxa })
        created += 1
      } catch (error) {
        const reason =
          error.errors?.nome ?? error.errors?.taxa ?? error.message
        failed.push({ row, reason })
      }
    }

    // As linhas com problema ficam no campo, para você corrigir e enviar de novo
    setBulkText(failed.map((f) => `${f.row.nome};${f.row.taxa}`).join('\n'))

    if (failed.length === 0) {
      setBulkResult({
        type: 'success',
        text: `${created} bairro(s) cadastrado(s) com sucesso.`,
      })
    } else {
      setBulkResult({
        type: 'error',
        text:
          `${created} cadastrado(s). ${failed.length} com problema: ` +
          failed.map((f) => `${f.row.nome || '(vazio)'} (${f.reason})`).join('; '),
      })
    }

    if (created > 0) neighborhoods.reload()
    setBulkBusy(false)
  }

  let content

  if (neighborhoods.status === 'loading') {
    content = <StatusMessage type="loading" title="Carregando bairros..." />
  } else if (neighborhoods.status === 'error') {
    content = (
      <StatusMessage
        type="error"
        title="Não foi possível carregar os bairros"
        message={neighborhoods.error.message}
        onRetry={neighborhoods.reload}
      />
    )
  } else if (neighborhoods.data.length === 0) {
    content = (
      <StatusMessage
        type="empty"
        title="Nenhum bairro cadastrado"
        message="Cadastre os bairros atendidos e a taxa de entrega de cada um."
      >
        <Link to="/admin/bairros/novo" className="btn">
          Cadastrar bairro
        </Link>
      </StatusMessage>
    )
  } else {
    const term = normalizeText(search.trim())
    const visible = neighborhoods.data.filter((n) =>
      normalizeText(n.nome).includes(term),
    )

    content = (
      <>
        <div className="filters">
          <div className="field">
            <label htmlFor="busca-bairro">Buscar bairro</label>
            <input
              id="busca-bairro"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        {visible.length === 0 ? (
          <StatusMessage
            type="empty"
            title="Nenhum bairro encontrado"
            message="Tente buscar por outro nome."
          />
        ) : (
          <>
            <p className="catalog__count" role="status">
              {visible.length === 1 ? '1 bairro' : `${visible.length} bairros`}
            </p>

            <div
              className="table-wrap"
              role="region"
              aria-label="Tabela de bairros"
              tabIndex={0}
            >
              <table className="admin-table">
                <caption className="visually-hidden">
                  Bairros atendidos e taxas de entrega
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Bairro</th>
                    <th scope="col">Taxa de entrega</th>
                    <th scope="col">Situação</th>
                    <th scope="col">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((n) => (
                    <tr key={n.id}>
                      <th scope="row" className="admin-table__name">
                        {n.nome}
                      </th>
                      <td>{formatPrice(n.taxa)}</td>
                      <td>
                        <span
                          className={`status-tag ${n.ativo ? 'status-tag--yes' : 'status-tag--no'}`}
                        >
                          {n.ativo ? 'Ativo' : 'Desativado'}
                        </span>
                      </td>
                      <td>
                        <div className="admin-table__actions">
                          <Link
                            to={`/admin/bairros/${n.id}/editar`}
                            className="btn btn--secondary btn--small"
                            aria-label={`Editar ${n.nome}`}
                          >
                            Editar
                          </Link>
                          <button
                            type="button"
                            className="btn btn--secondary btn--small"
                            onClick={() => handleToggle(n)}
                            aria-label={`${n.ativo ? 'Desativar' : 'Ativar'} ${n.nome}`}
                          >
                            {n.ativo ? 'Desativar' : 'Ativar'}
                          </button>
                          <button
                            type="button"
                            className="btn btn--danger btn--small"
                            onClick={() => {
                              setFeedback(null)
                              setToDelete(n)
                            }}
                            aria-label={`Excluir ${n.nome}`}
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
          </>
        )}
      </>
    )
  }

  return (
    <>
      <div className="page-actions">
        <h1>Bairros e taxas de entrega</h1>
        <Link to="/admin/bairros/novo" className="btn">
          Novo bairro
        </Link>
      </div>

      <p>
        O cliente escolhe o bairro na compra, e a taxa é somada ao pedido
        automaticamente. Bairros desativados não aparecem para o cliente.
      </p>

      {feedback && (
        <p
          className={`form-alert${feedback.type === 'success' ? ' form-alert--success' : ''}`}
          role={feedback.type === 'success' ? 'status' : 'alert'}
        >
          {feedback.text}
        </p>
      )}

      <section className="admin-card" aria-labelledby="bulk-title">
        <h2 id="bulk-title">Cadastrar vários bairros de uma vez</h2>
        <form onSubmit={handleBulk} className="bulk-form">
          <div className="field">
            <label htmlFor="bulk-text">
              Um bairro por linha, no formato Nome;taxa
            </label>
            <textarea
              id="bulk-text"
              value={bulkText}
              onChange={(event) => setBulkText(event.target.value)}
              placeholder={'Bairro Exemplo;6,00\nOutro Bairro;8,50'}
              aria-describedby="bulk-hint"
            />
            <p className="field__hint" id="bulk-hint">
              Separe o nome e a taxa com ponto e vírgula. Use vírgula nos
              centavos (ex.: 6,50). Linhas com problema ficam no campo para
              você corrigir.
            </p>
          </div>
          <button type="submit" className="btn btn--secondary" disabled={bulkBusy}>
            {bulkBusy ? 'Cadastrando...' : 'Cadastrar bairros'}
          </button>
          {bulkResult && (
            <p
              className={`form-alert${bulkResult.type === 'success' ? ' form-alert--success' : ''}`}
              role={bulkResult.type === 'success' ? 'status' : 'alert'}
            >
              {bulkResult.text}
            </p>
          )}
        </form>
      </section>

      <div className="admin-section">{content}</div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Excluir bairro?"
        message={
          toDelete
            ? `Tem certeza de que deseja excluir "${toDelete.nome}"? Pedidos antigos continuam guardados.`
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

export default AdminNeighborhoodsPage