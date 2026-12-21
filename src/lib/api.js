// Cliente da API do Raspberry Pi (server/upload-api.mjs).
//
// Por omissão fala same-origin: o Vite (dev e preview) faz proxy de
// /api, /files e /projects para a API no Pi, por isso o backoffice
// funciona pelo domínio público sem abrir outra porta no router.
// VITE_UPLOAD_API_URL continua a servir de override (ex.: desenvolvimento
// contra o Pi por Tailscale).

export const apiBase = (import.meta.env.VITE_UPLOAD_API_URL || "").replace(/\/$/, "")

const TOKEN_KEY = "perfil-admin-token"

export function getSessionToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || ""
  } catch {
    return ""
  }
}

export function setSessionToken(token) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token)
    else sessionStorage.removeItem(TOKEN_KEY)
  } catch {
    // sessionStorage indisponível: a sessão não sobrevive ao reload
  }
}

export function clearSessionToken() {
  setSessionToken("")
  try {
    sessionStorage.removeItem("perfil-upload-token")
  } catch {
    // ignorar
  }
}

function apiError(status, body) {
  const messages = {
    401: "Sessão expirada ou credenciais incorretas. Inicie sessão novamente.",
    403: "O servidor recusou a operação.",
    404: "O servidor não encontrou o registo pedido.",
    413: "O pedido é demasiado grande para o servidor.",
    429: "Demasiadas tentativas. Aguarde alguns minutos e tente novamente.",
    503: "O login do backoffice não está configurado no servidor.",
  }
  const error = new Error(body?.error || messages[status] || `O servidor respondeu ${status}.`)
  error.code = status === 401 ? "api/unauthorized" : `api/${status}`
  error.status = status
  return error
}

export async function apiFetch(path, { method = "GET", body, auth = false } = {}) {
  let response
  try {
    response = await fetch(`${apiBase}${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(auth && getSessionToken() ? { Authorization: `Bearer ${getSessionToken()}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    const error = new Error("Não foi possível ligar ao servidor. Confirme que o Raspberry Pi está ligado.")
    error.code = "api/unreachable"
    throw error
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw apiError(response.status, data)
  return data
}

export async function login(username, password) {
  const data = await apiFetch("/api/auth/login", {
    method: "POST",
    body: { username: username.trim(), password },
  })
  setSessionToken(data.token)
  return data.user
}

export async function fetchCurrentUser() {
  if (!getSessionToken()) return null
  try {
    const data = await apiFetch("/api/auth/me", { auth: true })
    return data.user
  } catch (error) {
    if (error.status === 401) clearSessionToken()
    throw error
  }
}

// Equivalente ao onSnapshot do Firestore: fetch imediato + polling
// moderado, chamando onChange apenas quando o conteúdo muda (para não
// apagar o que está a ser escrito nos formulários do backoffice).
export function watchEndpoint(path, map, onChange, onError, { auth = false, intervalMs = 15000 } = {}) {
  let active = true
  let lastSerialized = null
  let timer = null

  const load = async () => {
    try {
      const data = await apiFetch(path, { auth })
      if (!active) return
      const value = map(data)
      const serialized = JSON.stringify(value)
      if (serialized !== lastSerialized) {
        lastSerialized = serialized
        onChange(value)
      }
    } catch (error) {
      if (active) onError?.(error)
    }
  }

  load()
  timer = setInterval(load, intervalMs)
  return () => {
    active = false
    clearInterval(timer)
  }
}
