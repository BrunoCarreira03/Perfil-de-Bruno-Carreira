import { collection, doc, getDoc, getFirestore, onSnapshot } from "firebase/firestore"
import { defaultContact, defaultProjects } from "../data/defaultProjects"
import { mergeProfile } from "./profile"
import { firebaseApp } from "./firebase"

const db = firebaseApp ? getFirestore(firebaseApp) : null

export function watchProjects(onChange, onError) {
  return onSnapshot(
    collection(db, "projects"),
    (snapshot) => {
      if (!snapshot.empty) {
        onChange(snapshot.docs.map((project) => ({ id: project.id, ...project.data() })))
        return
      }

      getDoc(doc(db, "settings", "legacy-projects-imported"))
        .then((marker) => onChange(marker.exists() ? [] : defaultProjects))
        .catch(onError)
    },
    onError,
  )
}

export function watchProfile(onChange, onError) {
  if (!db) {
    onChange(mergeProfile(null))
    return () => {}
  }
  return onSnapshot(
    doc(db, "settings", "profile"),
    (snapshot) => onChange(mergeProfile(snapshot.exists() ? snapshot.data() : null)),
    (error) => {
      // Sem acesso ao Firestore a página mantém o perfil predefinido.
      onChange(mergeProfile(null))
      onError?.(error)
    },
  )
}

export function watchContact(onChange, onError) {
  return onSnapshot(
    doc(db, "settings", "contact"),
    (snapshot) => onChange(snapshot.exists() ? { ...defaultContact, ...snapshot.data() } : defaultContact),
    onError,
  )
}
