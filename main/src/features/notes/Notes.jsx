import { useState } from 'react'

const fieldStyle = {
  width: '100%',
  padding: '12px 16px',
  border: '2px solid #e7c6ff',
  borderRadius: '12px',
  fontSize: '1rem',
  outline: 'none',
  backgroundColor: '#c4c4d0',
  color: '#2d3748',
  caretColor: '#2d3748',
  fontFamily: 'inherit'
}

const textareaStyle = { ...fieldStyle, resize: 'vertical' }

const formStyle = { flexDirection: 'column', alignItems: 'flex-start' }

const emptyNote = { title: '', text: '' }

export default function Notes({ notes, handleAddNote, updateNote, deleteNote }) {
  const [draft, setDraft] = useState(emptyNote)
  const [editingId, setEditingId] = useState(null)
  const [editDraft, setEditDraft] = useState(emptyNote)

  const toNote = ({ title, text }) => ({ title: title.trim(), text })

  const hasContent = ({ title, text }) => title.trim() || text.trim()

  const addNote = async (e) => {
    e.preventDefault()
    if (!hasContent(draft)) return
    const saved = await handleAddNote(toNote(draft))
    if (saved) setDraft(emptyNote)
  }

  const startEdit = (note) => {
    setEditingId(note.id)
    setEditDraft({ title: note.title || '', text: note.text || '' })
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditDraft(emptyNote)
  }

  const saveEdit = async (e) => {
    e.preventDefault()
    if (!hasContent(editDraft)) return
    const saved = await updateNote(editingId, toNote(editDraft))
    if (saved) cancelEdit()
  }

  return (
    <div>
      <h2>Notes View 📝</h2>
      <form onSubmit={addNote} style={formStyle}>
        <input
          type="text"
          value={draft.title}
          onChange={(e) => setDraft(current => ({ ...current, title: e.target.value }))}
          placeholder="Title"
          style={fieldStyle}
        />
        <textarea
          rows="4"
          value={draft.text}
          onChange={(e) => setDraft(current => ({ ...current, text: e.target.value }))}
          placeholder="Write a quick note..."
          style={textareaStyle}
        />
        <button type="submit" style={{ marginTop: '10px' }}>Save Note</button>
      </form>
      <ul style={{ marginTop: '20px' }}>
        {notes.map(note => (
          <li key={note.id} style={{ backgroundColor: '#e7c6ff', alignItems: 'flex-start' }}>
            {editingId === note.id ? (
              <form
                onSubmit={saveEdit}
                onKeyDown={(e) => e.key === 'Escape' && cancelEdit()}
                style={{ ...formStyle, flex: 1, marginBottom: 0 }}
              >
                <input
                  type="text"
                  value={editDraft.title}
                  onChange={(e) => setEditDraft(current => ({ ...current, title: e.target.value }))}
                  placeholder="Title"
                  autoFocus
                  style={fieldStyle}
                />
                <textarea
                  rows="4"
                  value={editDraft.text}
                  onChange={(e) => setEditDraft(current => ({ ...current, text: e.target.value }))}
                  style={textareaStyle}
                />
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="submit">Save</button>
                  <button type="button" className="account-cancel-btn" onClick={cancelEdit}>
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div style={{ flex: 1, color: '#2d3748' }}>
                  {note.title && (
                    <h3 style={{ fontSize: '1.05rem', marginBottom: note.text ? '6px' : 0 }}>
                      {note.title}
                    </h3>
                  )}
                  {note.text && <p style={{ whiteSpace: 'pre-wrap' }}>{note.text}</p>}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button onClick={() => startEdit(note)}>Edit</button>
                  <button onClick={() => deleteNote(note.id)}>Delete</button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
