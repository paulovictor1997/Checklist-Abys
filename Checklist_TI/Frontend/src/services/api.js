// Thin wrapper around fetch for the Checklist TI API.
// The session lives in an httpOnly cookie, so each call only has to send the cookie along.
// Errors come back from the backend as { erro, codigo } and are turned into an ApiError.

export class ApiError extends Error {
  constructor(status, message, code) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

// The AuthProvider registers here to react when any call finds the session gone
// (expired, user deactivated) or a temporary password that still has to be replaced.
let sessionListener = null
export function setSessionListener(listener) {
  sessionListener = listener
}

// Answered by the proxy in front of the backend (Vite, Nginx) when the backend is down or
// restarting. These answers don't carry the backend's { erro, codigo }.
const UNAVAILABLE_STATUSES = [502, 503, 504]

function fallbackMessage(status) {
  return UNAVAILABLE_STATUSES.includes(status)
    ? 'O servidor está indisponível no momento. Aguarde alguns segundos e tente novamente.'
    : 'Erro inesperado. Tente novamente.'
}

async function request(method, path, { body, signal } = {}) {
  const options = {
    method,
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
    signal,
  }
  if (body instanceof FormData) {
    // The browser sets the multipart Content-Type (with its boundary) by itself.
    options.body = body
  } else if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json'
    options.body = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(`/api${path}`, options)
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError(
      0,
      'Não foi possível falar com o servidor. Verifique a conexão e tente novamente.',
      'NETWORK_ERROR',
    )
  }

  const data = response.status === 204 ? null : await response.json().catch(() => null)

  if (!response.ok) {
    const code = data?.codigo ?? 'UNEXPECTED_ERROR'
    if (code === 'NAO_AUTENTICADO') sessionListener?.onSessionExpired()
    if (code === 'TROCA_DE_SENHA_OBRIGATORIA') sessionListener?.onPasswordChangeRequired()
    throw new ApiError(response.status, data?.erro ?? fallbackMessage(response.status), code)
  }
  return data
}

export const api = {
  get: (path, options) => request('GET', path, options),
  post: (path, body, options) => request('POST', path, { ...options, body }),
  put: (path, body, options) => request('PUT', path, { ...options, body }),
  patch: (path, body, options) => request('PATCH', path, { ...options, body }),
  delete: (path, body, options) => request('DELETE', path, { ...options, body }),
}
