import { defaultContact, defaultProjects } from "../data/defaultProjects"
import { watchEndpoint } from "./api"
import { mergeProfile } from "./profile"

// Leitura pública a partir da API do Pi. Sem dados guardados (ou com a
// API inacessível) a página mantém os valores predefinidos, nunca fica
// em branco.

export function watchProjects(onChange, onError) {
  return watchEndpoint(
    "/api/public/projects",
    (data) => {
      const projects = Array.isArray(data.projects) ? data.projects : []
      if (projects.length) return projects
      return data.legacyImported ? [] : defaultProjects
    },
    onChange,
    (error) => {
      onChange(defaultProjects)
      onError?.(error)
    },
  )
}

export function watchProfile(onChange, onError) {
  return watchEndpoint(
    "/api/public/profile",
    (data) => mergeProfile(data.profile),
    onChange,
    (error) => {
      onChange(mergeProfile(null))
      onError?.(error)
    },
  )
}

export function watchContact(onChange, onError) {
  return watchEndpoint(
    "/api/public/contact",
    (data) => ({ ...defaultContact, ...(data.contact || {}) }),
    onChange,
    (error) => {
      onChange(defaultContact)
      onError?.(error)
    },
  )
}
