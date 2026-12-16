import React from "react";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { generateUniqueId } from "../utils/helpers";

const Notes = () => {
  const [notes, setNotes] = useLocalStorage("stickynotes-notes", []);

  // Adicionar nova nota
  const addNote = () => {
    const newNote = {
      id: generateUniqueId(),
      content: "",
    };
    setNotes((prevNotes) => [...prevNotes, newNote]);
  };

  // Atualizar conteúdo da nota
  const updateNote = (id, newContent) => {
    setNotes((prevNotes) =>
      prevNotes.map((note) =>
        note.id === id ? { ...note, content: newContent } : note
      )
    );
  };

  // Eliminar nota
  const deleteNote = (id) => {
    const confirmDelete = window.confirm(
      "Tem a certeza que pretende eliminar esta nota?"
    );

    if (confirmDelete) {
      setNotes((prevNotes) => prevNotes.filter((note) => note.id !== id));
    }
  };

  return (
    <section id="notas" aria-labelledby="notas-heading">
      <h2 id="notas-heading">Bloco de Notas</h2>
      <div className="note-container">
        {notes.map((note) => (
          <textarea
            key={note.id}
            className="note"
            value={note.content}
            onChange={(e) => updateNote(note.id, e.target.value)}
            onDoubleClick={() => deleteNote(note.id)}
            placeholder="Clique para escrever uma nota..."
            aria-label="Nota editável"
          />
        ))}
        <button
          className="add-note"
          type="button"
          onClick={addNote}
          aria-label="Adicionar nova nota"
        >
          +
        </button>
      </div>
    </section>
  );
};

export default Notes;
