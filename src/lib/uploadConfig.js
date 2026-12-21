// Configuração do armazenamento de ficheiros do backoffice.
//
// - Se VITE_UPLOAD_API_URL estiver definida (ex.: http://100.101.55.54:8080),
//   os uploads vão para a API própria no Raspberry Pi (server/upload-api.mjs).
// - Caso contrário, usa o Firebase Storage (exige plano Blaze).
//
// O token de escrita da API do Pi nunca vai no bundle: é pedido no
// backoffice e guardado apenas em sessionStorage.

export const uploadApiUrl = (import.meta.env.VITE_UPLOAD_API_URL || "").replace(/\/$/, "")
export const usePiUploads = uploadApiUrl.length > 0

const TOKEN_KEY = "perfil-upload-token"

export function getUploadToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || ""
  } catch {
    return ""
  }
}

export function setUploadToken(token) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token)
    else sessionStorage.removeItem(TOKEN_KEY)
  } catch {
    // sessionStorage indisponível: o token fica só no estado do formulário
  }
}
