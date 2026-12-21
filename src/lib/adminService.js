import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore"
import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from "firebase/storage"
import { defaultContact, defaultProjects } from "../data/defaultProjects"
import { db, storage } from "./adminFirebase"
import { getUploadToken, uploadApiUrl, usePiUploads } from "./uploadConfig"
import { mergeProfile, profileToSave } from "./profile"

export async function seedLegacyProjectsIfNeeded() {
  const markerRef = doc(db, "settings", "legacy-projects-imported")
  const marker = await getDoc(markerRef)
  if (marker.exists()) return

  const existing = await getDocs(collection(db, "projects"))
  const existingIds = new Set(existing.docs.map((project) => project.id))
  const batch = writeBatch(db)

  defaultProjects.forEach(({ id, ...project }) => {
    if (!existingIds.has(id)) {
      batch.set(doc(db, "projects", id), {
        ...project,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    }
  })

  batch.set(markerRef, { completedAt: serverTimestamp() })
  await batch.commit()
}

export function watchProjects(onChange, onError) {
  return onSnapshot(
    collection(db, "projects"),
    (snapshot) => {
      if (snapshot.empty) {
        getDoc(doc(db, "settings", "legacy-projects-imported"))
          .then((marker) => onChange(marker.exists() ? [] : defaultProjects))
          .catch(onError)
        return
      }

      onChange(snapshot.docs.map((project) => ({ id: project.id, ...project.data() })))
    },
    onError,
  )
}

export function watchContact(onChange, onError) {
  return onSnapshot(
    doc(db, "settings", "contact"),
    (snapshot) => onChange(snapshot.exists() ? { ...defaultContact, ...snapshot.data() } : defaultContact),
    onError,
  )
}

export async function saveProject({ id, values, images, installers, removedAssets, existing, onProgress }) {
  const projectRef = id ? doc(db, "projects", id) : doc(collection(db, "projects"))
  const projectId = projectRef.id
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
      createdAt: existing?.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    }

    await setDoc(projectRef, project)

    const cleanupErrors = await deleteAssets(removedAssets)
    return { projectId, cleanupErrors, project }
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
    const asset = await trackFile(() =>
      usePiUploads
        ? uploadToPi(projectId, folder, file, reportProgress)
        : uploadToFirebase(projectId, folder, file, reportProgress),
    )
    assets.push(asset)
    uploadedAssets.push(asset)
  }

  return assets
}

function uploadToFirebase(projectId, folder, file, reportProgress) {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-")
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}-${safeName}`
  const fileRef = ref(storage, `projects/${projectId}/${folder}/${uniqueName}`)
  const task = uploadBytesResumable(fileRef, file, {
    contentType: file.type || "application/octet-stream",
  })

  return new Promise((resolve, reject) => {
    task.on(
      "state_changed",
      (snapshot) => {
        const fraction = snapshot.totalBytes ? snapshot.bytesTransferred / snapshot.totalBytes : 0
        reportProgress?.(file, fraction)
      },
      reject,
      async () => {
        try {
          resolve({
            name: file.name,
            path: fileRef.fullPath,
            url: await getDownloadURL(fileRef),
            size: file.size,
            contentType: file.type || "application/octet-stream",
            provider: "firebase",
          })
        } catch (error) {
          reject(error)
        }
      },
    )
  })
}

function uploadToPi(projectId, folder, file, reportProgress) {
  const token = getUploadToken()
  if (!token) {
    return Promise.reject(
      Object.assign(new Error("Falta o token de upload do servidor."), { code: "pi/missing-token" }),
    )
  }

  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open("POST", `${uploadApiUrl}/projects/${encodeURIComponent(projectId)}/${folder}`)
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
            code: request.status === 401 ? "pi/unauthorized" : "pi/upload-failed",
          }),
        )
      }
    }
    request.onerror = () =>
      reject(
        Object.assign(new Error("Não foi possível ligar ao servidor de uploads."), {
          code: "pi/unreachable",
        }),
      )
    request.send(file)
  })
}

async function deleteAssets(assets = []) {
  const failures = []

  for (const asset of assets) {
    if (!asset.path) continue

    try {
      if (asset.provider === "pi") {
        const response = await fetch(`${uploadApiUrl}/files/${asset.path}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${getUploadToken()}` },
        })
        if (!response.ok && response.status !== 404) {
          throw new Error(`Servidor respondeu ${response.status}.`)
        }
      } else {
        await deleteObject(ref(storage, asset.path))
      }
    } catch (error) {
      failures.push({ name: asset.name, error })
    }
  }

  return failures
}

export async function deleteProject(project) {
  await deleteDoc(doc(db, "projects", project.id))
  const failures = await deleteAssets([...(project.images || []), ...(project.installFiles || [])])
  return failures
}

export function watchProfile(onChange, onError) {
  return onSnapshot(
    doc(db, "settings", "profile"),
    (snapshot) => onChange(mergeProfile(snapshot.exists() ? snapshot.data() : null)),
    onError,
  )
}

export async function saveProfile(values, avatarFile) {
  let avatar = values.avatar || null
  let uploadedAvatar = null
  try {
    if (avatarFile) {
      uploadedAvatar = usePiUploads
        ? await uploadToPi("perfil", "images", avatarFile, null)
        : await uploadToFirebase("perfil", "images", avatarFile, null)
      avatar = uploadedAvatar
    }
    const profile = profileToSave(values, avatar)
    await setDoc(
      doc(db, "settings", "profile"),
      { ...profile, updatedAt: serverTimestamp() },
      { merge: true },
    )
    // Foto antiga removida só depois de a nova estar guardada.
    if (uploadedAvatar && values.avatar?.path && values.avatar.path !== uploadedAvatar.path) {
      await deleteAssets([values.avatar]).catch(() => {})
    }
    return mergeProfile(profile)
  } catch (error) {
    if (uploadedAvatar) await deleteAssets([uploadedAvatar]).catch(() => {})
    throw error
  }
}

export async function saveContact(contact) {
  await setDoc(
    doc(db, "settings", "contact"),
    { ...contact, updatedAt: serverTimestamp() },
    { merge: true },
  )
}

export function watchNotes(onChange, onError) {
  return onSnapshot(collection(db, "notes"), (snapshot) => {
    const notes = snapshot.docs.map((note) => ({ id: note.id, ...note.data() }))
    notes.sort((a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0))
    onChange(notes)
  }, onError)
}

export async function createNote(title, content) {
  return addDoc(collection(db, "notes"), {
    title: title.trim(),
    content: content.trim(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export async function updateNote(id, title, content) {
  return updateDoc(doc(db, "notes", id), {
    title: title.trim(),
    content: content.trim(),
    updatedAt: serverTimestamp(),
  })
}

export async function removeNote(id) {
  return deleteDoc(doc(db, "notes", id))
}
