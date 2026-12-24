const KEY = 'checklist-lista-tarefas'

export function saveListSearch(search) {
  try {
    sessionStorage.setItem(KEY, search)
  } catch {
    return
  }
}

export function listAddress() {
  try {
    return `/${sessionStorage.getItem(KEY) ?? ''}`
  } catch {
    return '/'
  }
}
