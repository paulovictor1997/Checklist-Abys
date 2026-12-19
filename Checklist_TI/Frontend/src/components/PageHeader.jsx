import '../styles/page-header.css'

// Title row at the top of each internal page; `actions` go on the right (e.g. "Criar tarefa").
export function PageHeader({ title, description, actions }) {
  return (
    <header className="page-header">
      <div className="page-header__text">
        <h1 className="page-header__title">{title}</h1>
        {description && <p className="page-header__description">{description}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </header>
  )
}
