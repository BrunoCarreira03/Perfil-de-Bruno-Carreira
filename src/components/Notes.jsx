import { Plus, Trash2 } from "lucide-react"
import { useLocalStorage } from "../hooks/useLocalStorage"
import { generateUniqueId } from "../utils/helpers"
import { Badge } from "./shadcn/badge"
import { Button } from "./shadcn/button"
import { Card, CardContent, CardHeader } from "./shadcn/card"
import { Textarea } from "./shadcn/textarea"

const Notes = () => {
  const [notes, setNotes] = useLocalStorage("stickynotes-notes", [])

  const addNote = () => {
    setNotes((previousNotes) => [
      ...previousNotes,
      { id: generateUniqueId(), content: "" },
    ])
  }

  const updateNote = (id, content) => {
    setNotes((previousNotes) =>
      previousNotes.map((note) => (note.id === id ? { ...note, content } : note)),
    )
  }

  const deleteNote = (id) => {
    if (window.confirm("Tem a certeza que pretende eliminar esta nota?")) {
      setNotes((previousNotes) => previousNotes.filter((note) => note.id !== id))
    }
  }

  return (
    <section className="site-section notes-section" id="notas" aria-labelledby="notas-heading">
      <div className="site-container">
        <div className="section-heading">
          <div>
            <p className="section-kicker">Neste navegador</p>
            <h2 id="notas-heading">Bloco de notas</h2>
            <p>As notas são guardadas automaticamente neste dispositivo.</p>
          </div>
        </div>

        <div className="notes-grid">
          {notes.map((note, index) => (
            <Card className="note-card" key={note.id}>
              <CardHeader className="note-card-header">
                <Badge variant="outline">Nota {index + 1}</Badge>
                <Button
                  aria-label={`Eliminar nota ${index + 1}`}
                  onClick={() => deleteNote(note.id)}
                  size="icon"
                  type="button"
                  variant="ghost"
                >
                  <Trash2 size={16} aria-hidden="true" />
                </Button>
              </CardHeader>
              <CardContent className="note-card-content">
                <Textarea
                  aria-label={`Conteúdo da nota ${index + 1}`}
                  className="note-textarea"
                  onChange={(event) => updateNote(note.id, event.target.value)}
                  placeholder="Escreva a sua nota..."
                  value={note.content}
                />
              </CardContent>
            </Card>
          ))}

          <Card className="add-note-card">
            <CardContent className="add-note-content">
              <p>Crie uma nota para guardar uma ideia ou lembrete.</p>
              <Button onClick={addNote} type="button" variant="outline">
                <Plus size={16} aria-hidden="true" />
                Adicionar nota
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  )
}

export default Notes
