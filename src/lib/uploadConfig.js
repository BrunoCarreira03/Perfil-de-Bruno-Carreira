// Compatibilidade: a base da API vive em ./api (same-origin por omissão,
// VITE_UPLOAD_API_URL como override). Os uploads usam o token de sessão
// do backoffice; já não há token de upload para introduzir à parte.
export { apiBase as uploadApiUrl } from "./api"
