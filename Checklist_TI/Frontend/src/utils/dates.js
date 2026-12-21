// Dates as the backend sends them: deadlines are "YYYY-MM-DD" (a day, no time zone),
// other dates are ISO timestamps. Everything is shown in Brasília time.
const TIME_ZONE = 'America/Sao_Paulo'

const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

export function isValidDay(text) {
  const parts = typeof text === 'string' ? text.match(DAY_PATTERN) : null
  if (!parts) return false
  const date = new Date(`${text}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text
}

// "2026-12-21" -> "21/12/2026"
export function formatDay(day) {
  return day ? day.split('-').reverse().join('/') : ''
}

// Today in Brasília as "YYYY-MM-DD" (the same rule the backend uses for late tasks).
export function todayInBrasilia() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(new Date())
}

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

// ISO timestamp -> "21/12/2026" in Brasília time.
export function formatDate(isoText) {
  return isoText ? dateFormatter.format(new Date(isoText)) : ''
}
