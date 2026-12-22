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

const dayFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE })

// ISO timestamp -> its day in Brasília as "YYYY-MM-DD".
export function dayInBrasilia(isoText) {
  return dayFormatter.format(new Date(isoText))
}

// Today in Brasília as "YYYY-MM-DD" (the same rule the backend uses for late tasks).
export function todayInBrasilia() {
  return dayFormatter.format(new Date())
}

// addDays("2026-12-21", -1) -> "2026-12-20"
export function addDays(day, count) {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + count)
  return date.toISOString().slice(0, 10)
}

const timeFormatter = new Intl.DateTimeFormat('pt-BR', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
})

// ISO timestamp -> "14:05" in Brasília time.
export function formatTime(isoText) {
  return timeFormatter.format(new Date(isoText))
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

const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

// ISO timestamp -> "21/12/2026 às 14:05" in Brasília time.
export function formatDateTime(isoText) {
  if (!isoText) return ''
  const parts = Object.fromEntries(dateTimeFormatter.formatToParts(new Date(isoText)).map((p) => [p.type, p.value]))
  return `${parts.day}/${parts.month}/${parts.year} às ${parts.hour}:${parts.minute}`
}
