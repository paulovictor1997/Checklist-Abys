import { Spinner } from './Spinner'
import '../styles/button.css'

// Base button of the system.
// variant: primary (filled) | secondary (outline) | danger (delete and discard: error color, no fill)
// loading: shows the waiting indicator and blocks a second click while the request runs.
export function Button({
  variant = 'primary',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...props
}) {
  const classes = ['button', `button--${variant}`, loading && 'button--loading', className]
    .filter(Boolean)
    .join(' ')

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Spinner />}
      <span>{children}</span>
    </button>
  )
}
