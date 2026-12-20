import { collection, doc, getDoc, getFirestore, onSnapshot } from "firebase/firestore"
import { defaultContact, defaultProjects } from "../data/defaultProjects"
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

export function watchContact(onChange, onError) {
  return onSnapshot(
    doc(db, "settings", "contact"),
    (snapshot) => onChange(snapshot.exists() ? { ...defaultContact, ...snapshot.data() } : defaultContact),
    onError,
  )
}
