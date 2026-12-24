import { Spinner } from './Spinner'
import '../styles/button.css'

export function Button({
  variant = 'primary',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...props
}) {
  const classes = ['button', `button--${variant}`, loading && 'button--loading', className].filter(Boolean).join(' ')

  return (
    <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading && <Spinner />}
      <span>{children}</span>
    </button>
  )
}
