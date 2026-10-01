import { useCallback, useEffect, useRef, useState } from 'react'

const emptyNote = { title: '', text: '' }

const hasContent = ({ title, text }) => title.trim() || text.trim()

const toNote = ({ title, text }) => ({ title: title.trim(), text })

const formatDate = (value) =>
  new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

const newestFirst = (a, b) => new Date(b.created_at) - new Date(a.created_at)

function NoteActions({ note, onTogglePin, onDelete, children }) {
  const run = (action) => (e) => {
    e.stopPropagation()
    action()
  }

  return (
    <div className="notes-card-footer">
      {note.created_at && <time dateTime={note.created_at}>{formatDate(note.created_at)}</time>}
      <div className="notes-card-actions">
        <button
          type="button"
          className={`notes-pin-btn ${note.pinned ? 'is-pinned' : ''}`}
          onClick={run(onTogglePin)}
          aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
          title={note.pinned ? 'Unpin note' : 'Pin note'}
        >
          📌
        </button>
        <button type="button" onClick={run(onDelete)}>Delete</button>
        {children}
      </div>
    </div>
  )
}

function NoteCard({ note, onOpen, onTogglePin, onDelete }) {
  return (
    <div
      className="notes-card"
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && onOpen()}
    >
      {note.title && <h3 className="notes-card-title">{note.title}</h3>}
      {note.text && <p className="notes-card-text">{note.text}</p>}
      <NoteActions note={note} onTogglePin={onTogglePin} onDelete={onDelete} />
    </div>
  )
}

export default function Notes({ notes, handleAddNote, updateNote, deleteNote }) {
  const [draft, setDraft] = useState(emptyNote)
  const [composerOpen, setComposerOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editDraft, setEditDraft] = useState(emptyNote)
  const [search, setSearch] = useState('')
  const composerRef = useRef(null)

  const closeComposer = useCallback(async () => {
    const note = draft
    if (composerRef.current?.contains(document.activeElement)) document.activeElement.blur()
    setComposerOpen(false)
    setDraft(emptyNote)
    if (!hasContent(note)) return
    const saved = await handleAddNote(toNote(note))
    if (!saved) {
      setDraft(note)
      setComposerOpen(true)
    }
  }, [draft, handleAddNote])

  useEffect(() => {
    if (!composerOpen) return
    const handleMouseDown = (e) => {
      if (!composerRef.current?.contains(e.target)) closeComposer()
    }
    document.addEventListener('mousedown', handleMouseDown)
    return () => document.removeEventListener('mousedown', handleMouseDown)
  }, [composerOpen, closeComposer])

  const editingNote = notes.find(note => note.id === editingId)

  const openEditor = (note) => {
    setEditingId(note.id)
    setEditDraft({ title: note.title || '', text: note.text || '' })
  }

  const closeEditor = async () => {
    if (!editingNote) return
    setEditingId(null)
    const changes = toNote(editDraft)
    const unchanged =
      changes.title === (editingNote.title || '') && changes.text === (editingNote.text || '')
    if (unchanged || !hasContent(editDraft)) return
    const saved = await updateNote(editingNote.id, changes)
    if (!saved) setEditingId(editingNote.id)
  }

  const removeNote = (note) => {
    if (note.id === editingId) setEditingId(null)
    deleteNote(note.id)
  }

  const togglePin = (note) => updateNote(note.id, { pinned: !note.pinned })

  const query = search.trim().toLowerCase()
  const visibleNotes = notes
    .filter(note =>
      !query ||
      (note.title || '').toLowerCase().includes(query) ||
      (note.text || '').toLowerCase().includes(query)
    )
    .sort(newestFirst)
  const pinnedNotes = visibleNotes.filter(note => note.pinned)
  const otherNotes = visibleNotes.filter(note => !note.pinned)

  const renderGrid = (list) => (
    <div className="notes-grid">
      {list.map(note => (
        <NoteCard
          key={note.id}
          note={note}
          onOpen={() => openEditor(note)}
          onTogglePin={() => togglePin(note)}
          onDelete={() => removeNote(note)}
        />
      ))}
    </div>
  )

  return (
    <div className="notes-view">
      <div className="notes-header">
        <h2>Notes View 📝</h2>
        {notes.length > 0 && (
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes..."
          />
        )}
      </div>

      <div
        ref={composerRef}
        className={`notes-composer ${composerOpen ? 'is-open' : ''}`}
        onKeyDown={(e) => e.key === 'Escape' && closeComposer()}
      >
        {composerOpen && (
          <input
            type="text"
            className="notes-title-input"
            value={draft.title}
            onChange={(e) => setDraft(current => ({ ...current, title: e.target.value }))}
            placeholder="Title"
          />
        )}
        <textarea
          className="notes-text-input"
          rows={composerOpen ? 3 : 1}
          value={draft.text}
          onChange={(e) => setDraft(current => ({ ...current, text: e.target.value }))}
          onFocus={() => setComposerOpen(true)}
          onClick={() => setComposerOpen(true)}
          placeholder="Take a note..."
        />
        {composerOpen && (
          <div className="notes-composer-footer">
            <button type="button" className="account-cancel-btn" onClick={closeComposer}>
              Close
            </button>
          </div>
        )}
      </div>

      {notes.length === 0 && <p className="budget-empty">No notes yet. Click above to write your first one.</p>}
      {notes.length > 0 && visibleNotes.length === 0 && (
        <p className="budget-empty">No notes match "{search.trim()}".</p>
      )}

      {pinnedNotes.length > 0 && (
        <>
          <p className="notes-section-label">Pinned</p>
          {renderGrid(pinnedNotes)}
          {otherNotes.length > 0 && <p className="notes-section-label">Others</p>}
        </>
      )}
      {otherNotes.length > 0 && renderGrid(otherNotes)}

      {editingNote && (
        <div
          className="notes-modal-backdrop"
          onMouseDown={(e) => e.target === e.currentTarget && closeEditor()}
        >
          <div
            className="notes-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Edit note"
            onKeyDown={(e) => e.key === 'Escape' && closeEditor()}
          >
            <input
              type="text"
              className="notes-title-input"
              value={editDraft.title}
              onChange={(e) => setEditDraft(current => ({ ...current, title: e.target.value }))}
              placeholder="Title"
            />
            <textarea
              className="notes-text-input"
              rows={10}
              value={editDraft.text}
              onChange={(e) => setEditDraft(current => ({ ...current, text: e.target.value }))}
              placeholder="Note"
              autoFocus
            />
            <NoteActions
              note={editingNote}
              onTogglePin={() => togglePin(editingNote)}
              onDelete={() => removeNote(editingNote)}
            >
              <button type="button" onClick={closeEditor}>Close</button>
            </NoteActions>
          </div>
        </div>
      )}
    </div>
  )
}
