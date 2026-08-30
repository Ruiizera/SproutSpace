export default function Notes({ notes, newNote, setNewNote, handleAddNote, deleteNote }) {
  return (
    <div>
      <h2>Notes View 📝</h2>
      <form onSubmit={handleAddNote} style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
        <textarea
          rows="4"
          value={newNote}
          onChange={(e) => setNewNote(e.target.value)}
          placeholder="Write a quick note..."
          style={{
            width: '100%',
            padding: '12px 16px',
            border: '2px solid #e7c6ff',
            borderRadius: '12px',
            fontSize: '1rem',
            outline: 'none',
            backgroundColor: '#fafafc',
            resize: 'vertical',
            fontFamily: 'inherit'
          }}
        />
        <button type="submit" style={{ marginTop: '10px' }}>Save Note</button>
      </form>
      <ul style={{ marginTop: '20px' }}>
        {notes.map(note => (
          <li key={note.id} style={{ backgroundColor: '#e7c6ff', alignItems: 'flex-start' }}>
            <span style={{ whiteSpace: 'pre-wrap', flex: 1 }}>{note.text}</span>
            <button style={{ marginLeft: '10px' }} onClick={() => deleteNote(note.id)}>
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}