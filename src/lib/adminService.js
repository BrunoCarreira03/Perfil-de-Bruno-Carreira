import { defaultContact, defaultProjects } from "../data/defaultProjects"
import { apiBase, apiFetch, getSessionToken, watchEndpoint } from "./api"
import { mergeProfile, profileToSave } from "./profile"

// Backoffice sobre a API do Pi: dados em JSON no servidor, ficheiros na
// pasta de uploads, sessão Bearer obtida no login (admin). Mantém as
// assinaturas que os componentes já usavam com o Firestore.

export async function seedLegacyProjectsIfNeeded() {
  await apiFetch("/api/admin/projects/seed", {
    method: "POST",
    auth: true,
    body: { projects: defaultProjects },
  })
}

export function watchProjects(onChange, onError) {
  return watchEndpoint(
    "/api/admin/projects",
    (data) => {
      const projects = Array.isArray(data.projects) ? data.projects : []
      if (projects.length) return projects
      return data.legacyImported ? [] : defaultProjects
    },
    onChange,
    onError,
    { auth: true },
  )
}

export function watchContact(onChange, onError) {
  return watchEndpoint(
    "/api/public/contact",
    (data) => ({ ...defaultContact, ...(data.contact || {}) }),
    onChange,
    onError,
    { auth: true },
  )
}

function newProjectId() {
  return `projeto-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export async function saveProject({ id, values, images, installers, removedAssets, existing, onProgress }) {
  const projectId = id || newProjectId()
  const uploadedAssets = []

  try {
    const totalBytes = [...images, ...installers].reduce((sum, file) => sum + file.size, 0)
    let sentBytes = 0
    const reportProgress = (file, fraction) => {
      if (!onProgress || totalBytes === 0) return
      onProgress({
        fileName: file.name,
        percent: Math.min(100, Math.round(((sentBytes + file.size * fraction) / totalBytes) * 100)),
      })
    }
    const trackFile = async (uploadOne) => {
      const asset = await uploadOne()
      sentBytes += asset.size || 0
      return asset
    }
    const newImages = await uploadAssets(projectId, "images", images, uploadedAssets, reportProgress, trackFile)
    const newInstallers = await uploadAssets(projectId, "installers", installers, uploadedAssets, reportProgress, trackFile)
    onProgress?.({ fileName: "", percent: 100 })
    const project = {
      title: values.title.trim(),
      description: values.description.trim(),
      websiteUrl: values.websiteUrl.trim(),
      published: values.published,
      images: [...(values.images || []), ...newImages],
      installFiles: [...(values.installFiles || []), ...newInstallers],
      createdAt: existing?.createdAt || new Date().toISOString(),
    }

    const saved = await apiFetch(`/api/admin/projects/${encodeURIComponent(projectId)}`, {
      method: "PUT",
      auth: true,
      body: project,
    })

    const cleanupErrors = await deleteAssets(removedAssets)
    return { projectId, cleanupErrors, project: saved.project }
  } catch (error) {
    const cleanupErrors = await deleteAssets(uploadedAssets)
    if (cleanupErrors.length) {
      console.error("Não foi possível limpar todos os ficheiros enviados:", cleanupErrors)
    }
    throw error
  }
}

async function uploadAssets(projectId, folder, files, uploadedAssets, reportProgress, trackFile) {
  const assets = []
  for (const file of files) {
    const asset = await trackFile(() => uploadToPi(projectId, folder, file, reportProgress))
    assets.push(asset)
    uploadedAssets.push(asset)
  }
  return assets
}

function uploadToPi(projectId, folder, file, reportProgress) {
  const token = getSessionToken()
  if (!token) {
    return Promise.reject(
      Object.assign(new Error("Sessão expirada. Inicie sessão novamente."), { code: "api/unauthorized" }),
    )
  }

  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open("POST", `${apiBase}/projects/${encodeURIComponent(projectId)}/${folder}`)
    request.setRequestHeader("Authorization", `Bearer ${token}`)
    request.setRequestHeader("Content-Type", file.type || "application/octet-stream")
    request.setRequestHeader("X-File-Name", encodeURIComponent(file.name))
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) reportProgress?.(file, event.loaded / event.total)
    }
    request.onload = () => {
      let body = {}
      try {
        body = JSON.parse(request.responseText || "{}")
      } catch {
        body = {}
      }
      if (request.status >= 200 && request.status < 300) resolve(body)
      else {
        reject(
          Object.assign(new Error(body.error || "O servidor recusou o ficheiro."), {
            code: request.status === 401 ? "api/unauthorized" : "api/upload-failed",
            status: request.status,
          }),
        )
      }
    }
    request.onerror = () =>
      reject(
        Object.assign(new Error("Não foi possível ligar ao servidor de ficheiros."), {
          code: "api/unreachable",
        }),
      )
    request.send(file)
  })
}

async function deleteAssets(assets = []) {
  const failures = []

  for (const asset of assets) {
    if (!asset?.path) continue
    // Só ficheiros guardados no Pi podem ser apagados por esta API;
    // assets antigos de outro fornecedor ficam apenas desassociados.
    if (asset.provider && asset.provider !== "pi") continue

    try {
      const response = await fetch(`${apiBase}/files/${asset.path}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getSessionToken()}` },
      })
      if (!response.ok && response.status !== 404) {
        throw new Error(`Servidor respondeu ${response.status}.`)
      }
    } catch (error) {
      failures.push({ name: asset.name, error })
    }
  }

  return failures
}

export async function deleteProject(project) {
  await apiFetch(`/api/admin/projects/${encodeURIComponent(project.id)}`, {
    method: "DELETE",
    auth: true,
  })
  const failures = await deleteAssets([...(project.images || []), ...(project.installFiles || [])])
  return failures
}

export function watchProfile(onChange, onError) {
  return watchEndpoint(
    "/api/public/profile",
    (data) => mergeProfile(data.profile),
    onChange,
    onError,
    { auth: true },
  )
}

export async function saveProfile(values, avatarFile) {
  let avatar = values.avatar || null
  let uploadedAvatar = null
  try {
    if (avatarFile) {
      uploadedAvatar = await uploadToPi("perfil", "images", avatarFile, null)
      avatar = uploadedAvatar
    }
    const profile = profileToSave(values, avatar)
    const saved = await apiFetch("/api/admin/profile", { method: "PUT", auth: true, body: profile })
    // Foto antiga removida só depois de a nova estar guardada.
    if (uploadedAvatar && values.avatar?.path && values.avatar.path !== uploadedAvatar.path) {
      await deleteAssets([values.avatar]).catch(() => {})
    }
    return mergeProfile(saved.profile)
  } catch (error) {
    if (uploadedAvatar) await deleteAssets([uploadedAvatar]).catch(() => {})
    throw error
  }
}

export async function saveContact(contact) {
  await apiFetch("/api/admin/contact", { method: "PUT", auth: true, body: contact })
}

export function watchNotes(onChange, onError) {
  return watchEndpoint(
    "/api/admin/notes",
    (data) => {
      const notes = Array.isArray(data.notes) ? [...data.notes] : []
      notes.sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")))
      return notes
    },
    onChange,
    onError,
    { auth: true },
  )
}

export async function createNote(title, content) {
  const data = await apiFetch("/api/admin/notes", {
    method: "POST",
    auth: true,
    body: { title: title.trim(), content: content.trim() },
  })
  return data.note
}

export async function updateNote(id, title, content) {
  const data = await apiFetch(`/api/admin/notes/${encodeURIComponent(id)}`, {
    method: "PUT",
    auth: true,
    body: { title: title.trim(), content: content.trim() },
  })
  return data.note
}

export async function removeNote(id) {
  await apiFetch(`/api/admin/notes/${encodeURIComponent(id)}`, { method: "DELETE", auth: true })
}
