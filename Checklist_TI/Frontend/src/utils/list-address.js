// The task list keeps its filters in the address. The task page's "Tarefas" link goes
// back to the list as the user left it (saved for this browser tab only).
const KEY = 'checklist-lista-tarefas'

export function saveListSearch(search) {
  try {
    sessionStorage.setItem(KEY, search)
  } catch {
    // Storage unavailable (private mode, blocked): the link just opens the list.
  }
}

export function listAddress() {
  try {
    return `/${sessionStorage.getItem(KEY) ?? ''}`
  } catch {
    return '/'
  }
}
