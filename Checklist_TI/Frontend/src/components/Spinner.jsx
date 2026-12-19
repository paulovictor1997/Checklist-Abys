import '../styles/spinner.css'

// Spinning ring made only with CSS (the loading choice of the project: no library).
// Decorative: whoever shows it also tells what is happening in text.
export function Spinner({ size = 'small' }) {
  return <span className={`spinner spinner--${size}`} aria-hidden="true" />
}
