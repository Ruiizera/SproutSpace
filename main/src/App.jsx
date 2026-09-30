import './App.css'
import { useState, useEffect } from 'react'
import WorkspaceLayout from './layouts/WorkspaceLayout'
import Dashboard from './components/dashboard/Dashboard'
import TaskList from './features/tasks/TaskList'
import Notes from './features/notes/Notes'
import BudgetTracker from './features/budget/BudgetTracker'

function App() {
  const [activeTab, setActiveTab] = useState('Dashboard')
  
  // Tasks state
  const [tasks, setTasks] = useState(() => { 
    const savedTasks = localStorage.getItem('sprout_tasks');
    return savedTasks ? JSON.parse(savedTasks) : [];
  });
  
  useEffect(() => {
    localStorage.setItem('sprout_tasks', JSON.stringify(tasks));
  }, [tasks]);

  // Notes state
  const [notes, setNotes] = useState([])
  const [newNote, setNewNote] = useState('')

  // Budget accounts
  const [accounts, setAccounts] = useState(() => {
    if (localStorage.getItem('budget_transactions')) {
      localStorage.removeItem('budget_transactions');
    }
    const saved = localStorage.getItem('budget_accounts');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('budget_accounts', JSON.stringify(accounts));
  }, [accounts]);

  // Task Handlers
  const handleAddTask = (text, priority = 'Medium') => {
    if (!text.trim()) return
    setTasks([...tasks, { id: Date.now(), text, priority, completed: false }])
  }

  const toggleTask = (id) => {
    setTasks(tasks.map(task =>
      task.id === id ? { ...task, completed: !task.completed } : task
    ))
  }

  const deleteTask = (id) => {
    setTasks(tasks.filter(task => task.id !== id))
  }

  // Note Handlers
  const handleAddNote = (e) => {
    e.preventDefault()
    if (!newNote.trim()) return
    setNotes([...notes, { id: Date.now(), text: newNote }])
    setNewNote('')
  }

  const deleteNote = (id) => {
    setNotes(notes.filter(note => note.id !== id))
  }

  const handleSaveAccount = (account) => {
    if (account.id) {
      setAccounts(accounts.map(item =>
        item.id === account.id ? { ...item, ...account } : item
      ))
      return
    }

    setAccounts([
      ...accounts,
      {
        id: Date.now(),
        name: account.name,
        description: account.description,
        imageDataUrl: account.imageDataUrl,
        amount: account.amount
      }
    ])
  }

  const deleteAccount = (id) => {
    setAccounts(accounts.filter(account => account.id !== id))
  }

  const totalTasks = tasks.length
  const completedTasks = tasks.filter(t => t.completed).length
  const pendingTasks = totalTasks - completedTasks
  const remainingBalance = accounts.reduce((sum, account) => sum + Number(account.amount || 0), 0)

  return (
    <WorkspaceLayout activeTab={activeTab} setActiveTab={setActiveTab}>
      {activeTab === 'Dashboard' && (
        <Dashboard
          totalTasks={totalTasks}
          completedTasks={completedTasks}
          pendingTasks={pendingTasks}
          notesCount={notes.length}
          remainingBalance={remainingBalance}
        />
      )}

      {activeTab === 'Tasks' && (
        <TaskList
          tasks={tasks}
          onAddTask={handleAddTask}
          onToggleTask={toggleTask}
          onDeleteTask={deleteTask}
        />
      )}

      {activeTab === 'Notes' && (
        <Notes
          notes={notes}
          newNote={newNote}
          setNewNote={setNewNote}
          handleAddNote={handleAddNote}
          deleteNote={deleteNote}
        />
      )}

      {activeTab === 'Budget' && (
        <BudgetTracker
          accounts={accounts}
          onSaveAccount={handleSaveAccount}
          onDeleteAccount={deleteAccount}
          totalBalance={remainingBalance}
        />
      )}
    </WorkspaceLayout>
  )
}

export default App
