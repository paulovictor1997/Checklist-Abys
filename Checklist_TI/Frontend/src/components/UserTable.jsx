import { Link } from 'react-router-dom'
import { FiEdit2, FiFileText, FiKey, FiUnlock, FiUserCheck, FiUserX } from 'react-icons/fi'
import { ROLE_LABELS } from '../constants/roles'
import { SITUATION } from '../constants/users'
import { formatDateTime } from '../utils/dates'
import { getSituation, getUserPermissions } from '../utils/users'
import { Button } from './Button'
import { SituationBadge } from './SituationBadge'
import '../styles/user-table.css'

// List of users: a table on computers, one card per user on smaller screens (CSS only).
// The explicit roles keep it a table for screen readers when the CSS turns it into cards.
// busyId: user with an action running (its buttons wait).
export function UserTable({ users, actor, busyId, onEdit, onResetPassword, onUnblock, onDeactivate, onReactivate }) {
  return (
    <table className="user-table" role="table" aria-label="Usuários">
      <thead role="rowgroup" className="user-table__head">
        <tr role="row">
          <th role="columnheader" scope="col">Usuário</th>
          <th role="columnheader" scope="col">Perfil</th>
          <th role="columnheader" scope="col">Situação</th>
          <th role="columnheader" scope="col">Ações</th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {users.map((user) => {
          const can = getUserPermissions(actor, user)
          const situation = getSituation(user)
          const busy = busyId === user.id
          const action = (label) => ({
            variant: 'secondary',
            className: 'user-table__button',
            disabled: busy,
            // "Editar Ana": the name tells the repeated buttons apart for screen readers.
            'aria-label': `${label} ${user.nome}`,
          })
          return (
            <tr key={user.id} role="row" className="user-table__row" data-login={user.login}>
              <td role="cell" className="user-table__person">
                <span className="user-table__name">
                  {user.nome}
                  {user.id === actor.id && <span className="user-table__tag">Você</span>}
                  {user.principal && <span className="user-table__tag">Principal</span>}
                </span>
                <span className="user-table__detail">{user.login}</span>
                <span className="user-table__detail">{user.email}</span>
              </td>
              <td role="cell" className="user-table__role">{ROLE_LABELS[user.perfil]}</td>
              <td role="cell" className="user-table__situation">
                <SituationBadge situation={situation} />
                {situation === SITUATION.TEMPORARY && (
                  <span className="user-table__expiry">Vale até {formatDateTime(user.senhaExpiraEm)}</span>
                )}
              </td>
              <td role="cell" className="user-table__actions-cell">
                {!can.canEdit && (
                  <span className="user-table__locked">Só o administrador principal altera.</span>
                )}
                <div className="user-table__actions">
                  {can.canEdit && (
                    <Button {...action('Editar')} onClick={() => onEdit(user)}>
                      <FiEdit2 aria-hidden="true" />
                      Editar
                    </Button>
                  )}
                  {can.canUnblock && (
                    <Button {...action('Desbloquear')} onClick={() => onUnblock(user)}>
                      <FiUnlock aria-hidden="true" />
                      Desbloquear
                    </Button>
                  )}
                  {can.canResetPassword && (
                    <Button {...action('Redefinir senha de')} onClick={() => onResetPassword(user)}>
                      <FiKey aria-hidden="true" />
                      Redefinir senha
                    </Button>
                  )}
                  {can.canDeactivate && (
                    <Button {...action('Desativar')} variant="danger" onClick={() => onDeactivate(user)}>
                      <FiUserX aria-hidden="true" />
                      Desativar
                    </Button>
                  )}
                  {can.canReactivate && (
                    <Button {...action('Reativar')} onClick={() => onReactivate(user)}>
                      <FiUserCheck aria-hidden="true" />
                      Reativar
                    </Button>
                  )}
                  <Link
                    to={`/registro?pessoa=${user.id}`}
                    className="button button--secondary user-table__button"
                    aria-label={`Ver ações de ${user.nome}`}
                  >
                    <FiFileText aria-hidden="true" />
                    Ver ações
                  </Link>
                </div>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
