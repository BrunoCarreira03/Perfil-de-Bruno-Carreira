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
import { deleteObject, getDownloadURL, ref, uploadBytes } from "firebase/storage"
import { defaultContact, defaultProjects } from "../data/defaultProjects"
import { db, storage } from "./adminFirebase"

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

export async function saveProject({ id, values, images, installers, removedAssets, existing }) {
  const projectRef = id ? doc(db, "projects", id) : doc(collection(db, "projects"))
  const projectId = projectRef.id
  const uploadedAssets = []

  try {
    const newImages = await uploadAssets(projectId, "images", images, uploadedAssets)
    const newInstallers = await uploadAssets(projectId, "installers", installers, uploadedAssets)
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

async function uploadAssets(projectId, folder, files, uploadedAssets) {
  const assets = []

  for (const file of files) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-")
    const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}-${safeName}`
    const fileRef = ref(storage, `projects/${projectId}/${folder}/${uniqueName}`)
    await uploadBytes(fileRef, file, { contentType: file.type || "application/octet-stream" })
    const asset = {
      name: file.name,
      path: fileRef.fullPath,
      url: await getDownloadURL(fileRef),
      size: file.size,
      contentType: file.type || "application/octet-stream",
    }
    assets.push(asset)
    uploadedAssets.push(asset)
  }

  return assets
}

async function deleteAssets(assets = []) {
  const failures = []

  for (const asset of assets) {
    if (!asset.path) continue

    try {
      await deleteObject(ref(storage, asset.path))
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
