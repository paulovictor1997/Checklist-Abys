// Lines of the step editor. Each needs a stable key, so React doesn't mix up the inputs
// when one is removed or moved. A counter is enough (crypto.randomUUID needs HTTPS,
// and the portal starts on HTTP).
let lastKey = 0

export function newStep(text = '') {
  lastKey += 1
  return { key: lastKey, text }
}

export const stepInputId = (key) => `task-step-${key}`
