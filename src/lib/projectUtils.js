// Utilitários partilhados entre o portfólio público e o backoffice.

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return ""
  if (bytes < 1024) return `${bytes} B`
  const units = ["KB", "MB", "GB"]
  let value = bytes / 1024
  let unit = units[0]
  for (let i = 1; i < units.length && value >= 1024; i += 1) {
    value /= 1024
    unit = units[i]
  }
  return `${value >= 100 ? Math.round(value) : value.toFixed(1).replace(".", ",")} ${unit}`
}

// URLs vindos dos dados (Firestore/backoffice) só podem ser http(s) ou
// caminhos relativos do próprio site. Qualquer outro esquema
// (javascript:, data:, etc.) é descartado e devolve "".
export function safeUrl(value) {
  const url = typeof value === "string" ? value.trim() : ""
  if (!url) return ""
  if (url.startsWith("/") && !url.startsWith("//")) return url
  try {
    const parsed = new URL(url)
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? url : ""
  } catch {
    return ""
  }
}

export function normalizeText(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
}

export function projectMatchesSearch(project, search) {
  const query = normalizeText(search)
  if (!query) return true
  const haystack = normalizeText(
    [project.title, project.description, project.websiteUrl].filter(Boolean).join(" "),
  )
  return query.split(/\s+/).every((word) => haystack.includes(word))
}

export function filterProjects(projects, { search = "", filter = "all" } = {}) {
  return projects.filter((project) => {
    if (!projectMatchesSearch(project, search)) return false
    if (filter === "download") return (project.installFiles || []).length > 0
    if (filter === "website") return Boolean(project.websiteUrl)
    if (filter === "published") return project.published !== false
    if (filter === "draft") return project.published === false
    return true
  })
}

export function sortProjectsByTitle(projects) {
  return [...projects].sort((a, b) =>
    String(a.title || "").localeCompare(String(b.title || ""), "pt-PT"),
  )
}
