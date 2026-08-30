export default function WorkspaceLayout({ activeTab, setActiveTab, children }) {
  return (
    <div className="app-container">
      <aside className="sidebar">
        <h2>Sprout Space 🌱</h2>
        <nav>
          <ul>
            <li onClick={() => setActiveTab('Dashboard')}>Dashboard</li>
            <li onClick={() => setActiveTab('Tasks')}>Tasks</li>
            <li onClick={() => setActiveTab('Notes')}>Notes</li>
            <li onClick={() => setActiveTab('Budget')}>Budget Tracker</li>
          </ul>
        </nav>
      </aside>

      <main className="main-content">
        <header className="header">
          <h1>Welcome back!</h1>
        </header>
        <section className="content-area">
          {children}
        </section>
      </main>
    </div>
  )
}