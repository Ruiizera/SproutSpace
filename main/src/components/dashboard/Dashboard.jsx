export default function Dashboard({ totalTasks, completedTasks, pendingTasks, notesCount, remainingBalance, expensesLeftToPay, plannedToday }) {
  return (
    <div className="dashboard-view">
      <h2>Dashboard View 🌟</h2>
      <p className="subtitle"><i>"Small steps every day lead to big results!"</i></p>
      
      <div className="overview-container">
        <h3>Quick Overview 📊</h3>
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Total Tasks</span>
            <span className="stat-value">{totalTasks}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Completed</span>
            <span className="stat-value success">{completedTasks}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Pending</span>
            <span className="stat-value warning">{pendingTasks}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Saved Notes</span>
            <span className="stat-value">{notesCount}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Planned today</span>
            <span className="stat-value">{plannedToday}</span>
          </div>
          <div className="stat-card wide">
            <span className="stat-label">Left to pay this month</span>
            <span className="stat-value warning">₱{expensesLeftToPay.toLocaleString()}</span>
          </div>
          <div className="stat-card highlight">
            <span className="stat-label">Total in accounts</span>
            <span className="stat-value">₱{remainingBalance.toLocaleString()}</span>
          </div>
        </div>
      </div>
    </div>
  )
}