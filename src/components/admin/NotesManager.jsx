import { useEffect, useState } from "react"
import { FilePlus2, Pencil, Save, Trash2, X } from "lucide-react"
import { createNote, removeNote, updateNote, watchNotes } from "../../lib/adminService"
import { Alert, AlertDescription } from "../shadcn/alert"
import { Button } from "../shadcn/button"
import { Card, CardContent, CardHeader, CardTitle } from "../shadcn/card"
import { Input } from "../shadcn/input"
import { Label } from "../shadcn/label"
import { Textarea } from "../shadcn/textarea"

export default function NotesManager() {
  const [notes, setNotes] = useState([])
  const [title, setTitle] = useState("")
  const [content, setContent] = useState("")
  const [editingId, setEditingId] = useState(null)
  const [editingTitle, setEditingTitle] = useState("")
  const [editingContent, setEditingContent] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const [successMessage, setSuccessMessage] = useState("")

  useEffect(() => watchNotes((savedNotes) => {
    setNotes(savedNotes)
    setIsLoading(false)
  }, () => {
    setErrorMessage("Não foi possível carregar as notas do servidor.")
    setIsLoading(false)
  }), [])

  const add = async (event) => {
    event.preventDefault()
    if (!title.trim() && !content.trim()) {
      setErrorMessage("Escreva um título ou conteúdo antes de guardar a nota.")
      return
    }

    setErrorMessage("")
    setIsSaving(true)
    try {
      await createNote(title, content)
      setTitle("")
      setContent("")
      setSuccessMessage("Nota criada.")
    } catch {
      setErrorMessage("Não foi possível criar a nota. Confirme a sessão e tente novamente.")
    } finally {
      setIsSaving(false)
    }
  }

  const beginEdit = (note) => {
    setEditingId(note.id)
    setEditingTitle(note.title || "")
    setEditingContent(note.content || "")
    setErrorMessage("")
    setSuccessMessage("")
  }

  const saveEdit = async (event) => {
    event.preventDefault()
    setErrorMessage("")
    setIsSaving(true)
    try {
      await updateNote(editingId, editingTitle, editingContent)
      setEditingId(null)
      setSuccessMessage("Nota atualizada.")
    } catch {
      setErrorMessage("Não foi possível atualizar a nota. Confirme a sessão e tente novamente.")
    } finally {
      setIsSaving(false)
    }
  }

  const deleteNote = async (note) => {
    if (!window.confirm(`Eliminar a nota “${note.title || "sem título"}”?`)) return

    setErrorMessage("")
    try {
      await removeNote(note.id)
      setSuccessMessage("Nota eliminada.")
    } catch {
      setErrorMessage("Não foi possível eliminar a nota. Confirme a sessão e tente novamente.")
    }
  }

  return (
    <div className="admin-section">
      <div className="admin-section-heading">
        <div>
          <p className="admin-eyebrow">Organização</p>
          <h2>Notas</h2>
          <p>Notas privadas, guardadas no servidor e visíveis apenas com sessão de administração.</p>
        </div>
      </div>
      {errorMessage && <Alert className="admin-feedback" variant="destructive"><AlertDescription>{errorMessage}</AlertDescription></Alert>}
      {successMessage && <Alert className="admin-feedback"><AlertDescription>{successMessage}</AlertDescription></Alert>}

      <Card className="admin-panel-card admin-new-note">
        <CardHeader>
          <CardTitle><FilePlus2 size={19} aria-hidden="true" /> Nova nota</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="admin-form" onSubmit={add}>
            <div className="admin-field">
              <Label htmlFor="new-note-title">Título</Label>
              <Input id="new-note-title" maxLength={120} onChange={(event) => setTitle(event.target.value)} value={title} />
            </div>
            <div className="admin-field">
              <Label htmlFor="new-note-content">Conteúdo</Label>
              <Textarea id="new-note-content" maxLength={5000} onChange={(event) => setContent(event.target.value)} rows={4} value={content} />
            </div>
            <Button disabled={isSaving} type="submit">{isSaving ? "A guardar..." : "Criar nota"}</Button>
          </form>
        </CardContent>
      </Card>

      <div className="admin-notes-grid">
        {isLoading ? (
          <p className="admin-empty-state">A carregar notas...</p>
        ) : notes.length === 0 ? (
          <p className="admin-empty-state">Ainda não existem notas.</p>
        ) : notes.map((note) => (
          <Card className="admin-note-card" key={note.id}>
            {editingId === note.id ? (
              <CardContent>
                <form className="admin-form" onSubmit={saveEdit}>
                  <div className="admin-field">
                    <Label htmlFor={`note-title-${note.id}`}>Título</Label>
                    <Input id={`note-title-${note.id}`} maxLength={120} onChange={(event) => setEditingTitle(event.target.value)} value={editingTitle} />
                  </div>
                  <div className="admin-field">
                    <Label htmlFor={`note-content-${note.id}`}>Conteúdo</Label>
                    <Textarea id={`note-content-${note.id}`} maxLength={5000} onChange={(event) => setEditingContent(event.target.value)} rows={6} value={editingContent} />
                  </div>
                  <div className="admin-form-actions">
                    <Button disabled={isSaving} type="submit"><Save size={15} /> Guardar</Button>
                    <Button onClick={() => setEditingId(null)} type="button" variant="outline"><X size={15} /> Cancelar</Button>
                  </div>
                </form>
              </CardContent>
            ) : (
              <>
                <CardHeader className="admin-note-header">
                  <CardTitle>{note.title || "Sem título"}</CardTitle>
                  <div className="admin-icon-actions">
                    <Button aria-label={`Editar nota ${note.title || ""}`} onClick={() => beginEdit(note)} size="icon" type="button" variant="ghost"><Pencil size={15} /></Button>
                    <Button aria-label={`Eliminar nota ${note.title || ""}`} onClick={() => deleteNote(note)} size="icon" type="button" variant="ghost"><Trash2 size={15} /></Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="admin-note-content">{note.content || "Sem conteúdo."}</p>
                </CardContent>
              </>
            )}
          </Card>
        ))}
      </div>
    </div>
  )
}
