import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FiPlus, FiX } from 'react-icons/fi'
import { Button } from '../components/Button'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Loading } from '../components/Loading'
import { PageHeader } from '../components/PageHeader'
import { SearchField } from '../components/SearchField'
import { SelectField } from '../components/SelectField'
import { TemporaryPasswordDialog } from '../components/TemporaryPasswordDialog'
import { Toast } from '../components/Toast'
import { UserFormDialog } from '../components/UserFormDialog'
import { UserTable } from '../components/UserTable'
import { SITUATION_FILTERS } from '../constants/users'
import { useAuth } from '../hooks/useAuth'
import { useNotice } from '../hooks/useNotice'
import { api } from '../services/api'
import { getSituation, getUserPermissions, matchesSearch } from '../utils/users'
import '../styles/page.css'
import '../styles/users-page.css'

// The person has open tasks: besides the reason, a link to those tasks.
function describeError(error, user) {
  if (error.code !== 'RESPONSAVEL_COM_TAREFAS') return error.message
  return (
    <>
      <p>{error.message}</p>
      <Link to={`/?pessoa=${user.id}`}>Ver as tarefas desta pessoa</Link>
    </>
  )
}

// Tells which form field a backend refusal is about, to show it there.
function toFormFailure(error, user) {
  const failure = { message: describeError(error, user) }
  if (error.code === 'CONFLITO' || error.code === 'DADOS_INVALIDOS') {
    const isEmail = /e-mail/i.test(error.message)
    const isLogin = /login/i.test(error.message)
    // "…com este login ou e-mail": either one, so it stays at the bottom of the form.
    if (isEmail !== isLogin) failure.field = isEmail ? 'email' : 'login'
  }
  return failure
}

// Administrador only: list of users, new user form and the actions on each one.
export function UsersPage() {
  const { user: actor, refreshSession } = useAuth()
  const { notice, show: showNotice, dismiss: dismissNotice } = useNotice()

  // ── The list ──────────────────────────────────────────────────────────────
  const [users, setUsers] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [reloadCount, setReloadCount] = useState(0)
  const reload = () => setReloadCount((n) => n + 1)

  useEffect(() => {
    const controller = new AbortController()
    api
      .get('/usuarios', { signal: controller.signal })
      .then((data) => {
        setUsers(data.usuarios)
        setLoadError(null)
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error)
      })
    return () => controller.abort()
  }, [reloadCount])

  // ── Search and filter (the whole list is already here) ─────────────────────
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')
  const isFiltering = search.trim() !== '' || filter !== ''

  function clearFilters() {
    setSearch('')
    setFilter('')
  }

  function inFilter(user, option) {
    return !option.situations || option.situations.includes(getSituation(user))
  }

  const currentFilter = SITUATION_FILTERS.find((option) => option.value === filter)
  const visible = (users ?? []).filter((user) => inFilter(user, currentFilter) && matchesSearch(user, search.trim()))
  const filterOptions = SITUATION_FILTERS.map((option) => ({
    value: option.value,
    label: users ? `${option.label} (${users.filter((user) => inFilter(user, option)).length})` : option.label,
  }))

  // ── Actions ───────────────────────────────────────────────────────────────
  const [dialog, setDialog] = useState(null) // { type, user?, password? }
  const [busyId, setBusyId] = useState(null)
  const closeDialog = () => setDialog(null)

  async function createUser(data) {
    try {
      const { usuario, senhaTemporaria } = await api.post('/usuarios', data)
      reload()
      setDialog({ type: 'password', user: usuario, password: senhaTemporaria })
      return null
    } catch (error) {
      return toFormFailure(error)
    }
  }

  async function editUser(data) {
    const { user } = dialog
    try {
      const { usuario } = await api.patch(`/usuarios/${user.id}`, data)
      closeDialog()
      reload()
      // The own name also shows in the navbar.
      if (user.id === actor.id) refreshSession()
      showNotice(`Dados de ${usuario.nome} salvos.`)
      return null
    } catch (error) {
      return toFormFailure(error, user)
    }
  }

  async function resetPassword() {
    const { user } = dialog
    try {
      const { usuario, senhaTemporaria } = await api.post(`/usuarios/${user.id}/redefinir-senha`)
      reload()
      setDialog({ type: 'password', user: usuario, password: senhaTemporaria })
      return null
    } catch (error) {
      return error.message
    }
  }

  async function deactivate() {
    const { user } = dialog
    try {
      await api.post(`/usuarios/${user.id}/desativar`)
      closeDialog()
      reload()
      showNotice(`${user.nome} foi desativado(a).`)
      return null
    } catch (error) {
      return describeError(error, user)
    }
  }

  // Unblock and reactivate give access back and are easy to undo: no confirmation.
  async function runDirectly(user, action, successText) {
    setBusyId(user.id)
    try {
      await api.post(`/usuarios/${user.id}/${action}`)
      showNotice(successText)
    } catch (error) {
      showNotice(error.message, 'error')
    }
    setBusyId(null)
    // Also after an error: someone else may have changed this user meanwhile.
    reload()
  }

  function renderList() {
    if (!users) return loadError ? null : <Loading label="Carregando usuários…" />
    if (visible.length === 0) {
      return (
        <div className="users-page__empty">
          <p>Nenhum usuário encontrado.</p>
          <Button variant="secondary" onClick={clearFilters}>
            <FiX aria-hidden="true" />
            Limpar busca e filtro
          </Button>
        </div>
      )
    }
    return (
      <UserTable
        users={visible}
        actor={actor}
        busyId={busyId}
        onEdit={(user) => setDialog({ type: 'edit', user })}
        onResetPassword={(user) => setDialog({ type: 'reset', user })}
        onDeactivate={(user) => setDialog({ type: 'deactivate', user })}
        onUnblock={(user) => runDirectly(user, 'desbloquear', `${user.nome} pode entrar de novo, com a mesma senha.`)}
        onReactivate={(user) => runDirectly(user, 'reativar', `${user.nome} foi reativado(a).`)}
      />
    )
  }

  const count = `${visible.length} ${visible.length === 1 ? 'usuário' : 'usuários'}`

  return (
    <section className="page users-page">
      <PageHeader
        title="Usuários"
        actions={
          <Button onClick={() => setDialog({ type: 'new' })}>
            <FiPlus aria-hidden="true" />
            Novo usuário
          </Button>
        }
      />

      <div className="users-page__filters" role="search">
        <SearchField
          id="user-search"
          label="Buscar"
          placeholder="Nome, login ou e-mail"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <SelectField
          id="user-situation"
          label="Situação"
          options={filterOptions}
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        />
      </div>

      {loadError && (
        <div className="form-error users-page__error" role="alert">
          <p>
            {loadError.status === 0
              ? loadError.message
              : `Não foi possível carregar os usuários. ${loadError.message}`}
          </p>
          <Button variant="secondary" onClick={reload}>
            Tentar novamente
          </Button>
        </div>
      )}

      <p className="users-page__summary" aria-live="polite">
        {users && (isFiltering ? `${count} de ${users.length}` : count)}
      </p>

      {renderList()}

      {dialog?.type === 'new' && <UserFormDialog onSave={createUser} onClose={closeDialog} />}
      {dialog?.type === 'edit' && (
        <UserFormDialog
          user={dialog.user}
          canChangeRole={getUserPermissions(actor, dialog.user).canChangeRole}
          onSave={editUser}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === 'reset' && (
        <ConfirmDialog
          title="Redefinir senha"
          message={
            <>
              O sistema vai gerar uma senha temporária para <strong>{dialog.user.nome}</strong>. A senha
              atual deixa de valer e, se a pessoa estiver usando o sistema, ela sai na hora.
            </>
          }
          confirmLabel="Gerar nova senha"
          onConfirm={resetPassword}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === 'deactivate' && (
        <ConfirmDialog
          title="Desativar usuário"
          message={
            <>
              <strong>{dialog.user.nome}</strong> perde o acesso na hora. O histórico continua guardado, e
              você pode reativar o usuário depois.
            </>
          }
          confirmLabel="Desativar"
          danger
          onConfirm={deactivate}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === 'password' && (
        <TemporaryPasswordDialog user={dialog.user} password={dialog.password} onClose={closeDialog} />
      )}

      <Toast notice={notice} onDismiss={dismissNotice} />
    </section>
  )
}
