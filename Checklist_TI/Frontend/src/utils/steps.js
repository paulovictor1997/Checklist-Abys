let lastKey = 0

export function newStep(text = '') {
  lastKey += 1
  return { key: lastKey, text }
}

export const stepInputId = (key) => `task-step-${key}`
