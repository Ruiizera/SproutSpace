export default function Dashboard({ totalTasks, completedTasks, pendingTasks, notesCount, remainingBalance }) {
  return (
    <div>
      <h2>Dashboard View 🌟</h2>
      <p><i>"Small steps every day lead to big results!"</i></p>
      
      <div style={{ marginTop: '20px', padding: '15px', border: '1px solid #e7c6ff', borderRadius: '12px', backgroundColor: '#ffd6ff' }}>
        <h3>Quick Overview 📊</h3>
        <p>Total Tasks: <strong>{totalTasks}</strong></p>
        <p>Completed: <strong>{completedTasks}</strong></p>
        <p>Pending: <strong>{pendingTasks}</strong></p>
        <p>Saved Notes: <strong>{notesCount}</strong></p>
        <p>Remaining Budget: <strong>₱{remainingBalance.toLocaleString()}</strong></p>
      </div>
    </div>
  )
}