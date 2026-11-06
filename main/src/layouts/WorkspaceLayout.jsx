import { version } from '../../package.json'

const TABS = [
  { id: 'Dashboard', label: 'Dashboard' },
  { id: 'Tasks', label: 'Tasks' },
  { id: 'Schedule', label: 'Schedule' },
  { id: 'Notes', label: 'Notes' },
  { id: 'Links', label: 'Link Garden' },
  { id: 'Budget', label: 'Budget Tracker' },
  { id: 'Expenses', label: 'Expenses' },
  { id: 'Habits', label: 'Habit Tracker' }
]

export default function WorkspaceLayout({ activeTab, setActiveTab, userEmail, onSignOut, children }) {
  return (
    <div className="app-container">
      <aside className="sidebar">
        <h2>
          Sprout Space 🌱 <span className="app-version"> {version}</span>
        </h2>
        <nav>
          <ul>
            {TABS.map(tab => (
              <li
                key={tab.id}
                className={activeTab === tab.id ? 'active' : ''}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </li>
            ))}
          </ul>
        </nav>
        {onSignOut && (
          <div className="sidebar-account">
            <span className="sidebar-email">{userEmail}</span>
            <button type="button" className="sign-out-btn" onClick={onSignOut}>
              Sign out
            </button>
          </div>
        )}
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
