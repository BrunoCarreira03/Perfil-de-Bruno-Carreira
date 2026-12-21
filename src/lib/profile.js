// Perfil público editável no backoffice (Firestore: settings/profile).
//
// A página pública usa sempre mergeProfile(): qualquer campo em falta,
// vazio ou inválido cai para os valores predefinidos abaixo, por isso o
// site nunca fica em branco mesmo sem documento ou sem Firestore.

export const defaultProfile = {
  name: "Bruno Sebastião Carreira",
  role: "Técnico de Eletrónica, Automação e Computadores",
  eyebrow: "Tecnologia, eletrónica e desenvolvimento",
  bio:
    "Atualmente, estou a prosseguir os estudos em Tecnologias e Programação em Sistemas de Informação. " +
    "Tenho experiência na criação e manutenção de websites, além de conhecimentos em eletrónica e " +
    "automação. Procuro novos desafios e oportunidades de aprendizagem para continuar a crescer " +
    "profissionalmente.",
  highlights: ["Desenvolvimento web", "Eletrónica e automação", "Aplicações com download"],
  avatar: null,
  avatarUrl: "/img/img.jpg",
  githubUrl: "https://github.com/BrunoCarreira03",
  linkedinUrl: "",
}

const cleanText = (value, fallback) => {
  const text = typeof value === "string" ? value.trim() : ""
  return text || fallback
}

const cleanUrl = (value, fallback) => {
  const url = typeof value === "string" ? value.trim() : ""
  if (!url) return fallback
  if (url.startsWith("/") && !url.startsWith("//")) return url
  try {
    const parsed = new URL(url)
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? url : fallback
  } catch {
    return fallback
  }
}

const cleanHighlights = (value) => {
  const items = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split("\n")
      : []
  const cleaned = items
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean)
    .slice(0, 6)
  return cleaned.length ? cleaned : [...defaultProfile.highlights]
}

const cleanAvatar = (value) => {
  if (!value || typeof value !== "object") return null
  const url = cleanUrl(value.url, "")
  if (!url) return null
  return {
    name: cleanText(value.name, "avatar"),
    path: typeof value.path === "string" ? value.path : "",
    url,
    size: Number.isFinite(value.size) ? value.size : 0,
    provider: typeof value.provider === "string" ? value.provider : "",
  }
}

export function mergeProfile(saved) {
  const data = saved && typeof saved === "object" ? saved : {}
  const avatar = cleanAvatar(data.avatar)
  return {
    name: cleanText(data.name, defaultProfile.name),
    role: cleanText(data.role, defaultProfile.role),
    eyebrow: cleanText(data.eyebrow, defaultProfile.eyebrow),
    bio: cleanText(data.bio, defaultProfile.bio),
    highlights: cleanHighlights(data.highlights),
    avatar,
    avatarUrl: avatar?.url || cleanUrl(data.avatarUrl, defaultProfile.avatarUrl),
    githubUrl: cleanUrl(data.githubUrl, defaultProfile.githubUrl),
    linkedinUrl: cleanUrl(data.linkedinUrl, defaultProfile.linkedinUrl),
  }
}

// Prepara os valores do formulário do backoffice para guardar no Firestore.
export function profileToSave(values, avatar) {
  const merged = mergeProfile({ ...values, avatar })
  return {
    name: merged.name,
    role: merged.role,
    eyebrow: merged.eyebrow,
    bio: merged.bio,
    highlights: merged.highlights,
    avatar: merged.avatar,
    avatarUrl: merged.avatarUrl,
    githubUrl: merged.githubUrl,
    linkedinUrl: merged.linkedinUrl,
  }
}
