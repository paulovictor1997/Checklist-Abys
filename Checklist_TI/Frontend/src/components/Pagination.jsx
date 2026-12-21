import { FiChevronLeft, FiChevronRight } from 'react-icons/fi'
import { Button } from './Button'
import '../styles/pagination.css'

// "Anterior / Página X de Y / Próxima". Hidden when everything fits in one page.
export function Pagination({ page, totalPages, onChange, label = 'Páginas' }) {
  if (totalPages <= 1) return null

  return (
    <nav className="pagination" aria-label={label}>
      <Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <FiChevronLeft aria-hidden="true" />
        Anterior
      </Button>
      <p className="pagination__status">
        Página {page} de {totalPages}
      </p>
      <Button variant="secondary" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Próxima
        <FiChevronRight aria-hidden="true" />
      </Button>
    </nav>
  )
}
