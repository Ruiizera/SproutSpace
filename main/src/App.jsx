import './App.css'
import { useState, useEffect } from 'react'
import { supabase, openedFromRecoveryLink } from './lib/supabase'
import WorkspaceLayout from './layouts/WorkspaceLayout'
import SignIn from './components/auth/SignIn'
import SetPassword from './components/auth/SetPassword'
import Dashboard from './components/dashboard/Dashboard'
import TaskList from './features/tasks/TaskList'
import Notes from './features/notes/Notes'
import BudgetTracker from './features/budget/BudgetTracker'
import ExpenseTracker from './features/expenses/ExpenseTracker'
import Links from './features/links/Links'
import Schedule from './features/schedule/Schedule'
import { inMonth, leftToPay, toMonthKey } from './features/expenses/expenseUtils'

const toAccount = (row) => ({
  id: row.id,
  name: row.name,
  description: row.description || '',
  imageDataUrl: row.image_data_url || '',
  amount: Number(row.amount)
})

const toAccountRow = (account) => ({
  name: account.name,
  description: account.description,
  image_data_url: account.imageDataUrl,
  amount: account.amount
})

// Uploads anything saved in this browser before cloud sync existed, then clears it.
// Shared promise so React StrictMode's double effect run doesn't insert twice.
let localImport = null

const importLocalData = () => {
  if (!localImport) {
    localImport = (async () => {
      const localAccounts = JSON.parse(localStorage.getItem('budget_accounts') || '[]')
      if (localAccounts.length) {
        const { error } = await supabase.from('accounts').insert(localAccounts.map(toAccountRow))
        if (error) throw error
      }
      localStorage.removeItem('budget_accounts')

      const localTasks = JSON.parse(localStorage.getItem('sprout_tasks') || '[]')
      if (localTasks.length) {
        const { error } = await supabase.from('tasks').insert(
          localTasks.map(({ text, priority, completed }) => ({ text, priority, completed }))
        )
        if (error) throw error
      }
      localStorage.removeItem('sprout_tasks')
      localStorage.removeItem('budget_transactions')
    })()
  }
  return localImport
}

function App() {
  const [activeTab, setActiveTab] = useState('Dashboard')
  const [session, setSession] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  const [recoveringPassword, setRecoveringPassword] = useState(openedFromRecoveryLink)
  const [syncError, setSyncError] = useState('')

  const [tasks, setTasks] = useState([])
  const [notes, setNotes] = useState([])
  const [accounts, setAccounts] = useState([])
  const [expenses, setExpenses] = useState([])
  const [links, setLinks] = useState([])
  const [linkCategories, setLinkCategories] = useState([])
  const [scheduleBlocks, setScheduleBlocks] = useState([])

  useEffect(() => {
    if (!supabase) return

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setAuthReady(true)
    })

    const { data } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession)
      if (event === 'PASSWORD_RECOVERY') setRecoveringPassword(true)
    })

    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user?.id

  useEffect(() => {
    if (!userId) return
    let cancelled = false

    const loadData = async () => {
      try {
        await importLocalData()
      } catch (error) {
        console.error('Could not import local data', error)
      }

      const [accountsResult, tasksResult, notesResult, expensesResult, categoriesResult, linksResult, scheduleResult] = await Promise.all([
        supabase.from('accounts').select('*').order('created_at'),
        supabase.from('tasks').select('*').order('created_at'),
        supabase.from('notes').select('*').order('created_at'),
        supabase.from('expenses').select('*').order('created_at'),
        supabase.from('link_categories').select('*').order('name'),
        supabase.from('links').select('*').order('created_at', { ascending: false }),
        supabase.from('schedule_blocks').select('*').order('day').order('start_time')
      ])

      if (cancelled) return

      const failed = accountsResult.error || tasksResult.error || notesResult.error
      if (failed) {
        setSyncError(failed.message)
        return
      }

      setAccounts(accountsResult.data.map(toAccount))
      setTasks(tasksResult.data)
      setNotes(notesResult.data)

      if (expensesResult.error) {
        setSyncError(expensesResult.error.message)
      } else {
        setExpenses(expensesResult.data)
      }

      if (categoriesResult.error || linksResult.error) {
        if (!expensesResult.error) {
          setSyncError((categoriesResult.error || linksResult.error).message)
        }
      } else {
        setLinkCategories(categoriesResult.data)
        setLinks(linksResult.data)
      }

      if (scheduleResult.error) {
        const message = /schedule_blocks/i.test(scheduleResult.error.message)
          ? 'The schedule table is not set up yet. Run main/supabase/schedule.sql in the Supabase SQL editor, then refresh.'
          : scheduleResult.error.message
        if (!expensesResult.error && !categoriesResult.error && !linksResult.error) {
          setSyncError(message)
        }
      } else {
        setScheduleBlocks(scheduleResult.data)
      }
    }

    loadData()
    return () => {
      cancelled = true
    }
  }, [userId])

  const reportError = (error) => {
    console.error(error)
    setSyncError(error.message)
  }

  // Task Handlers
  const handleAddTask = async (text, priority = 'Medium') => {
    if (!text.trim()) return
    const { data, error } = await supabase
      .from('tasks')
      .insert({ text, priority })
      .select()
      .single()
    if (error) return reportError(error)
    setTasks(current => [...current, data])
  }

  const toggleTask = async (id) => {
    const task = tasks.find(item => item.id === id)
    if (!task) return
    const { error } = await supabase
      .from('tasks')
      .update({ completed: !task.completed })
      .eq('id', id)
    if (error) return reportError(error)
    setTasks(current => current.map(item =>
      item.id === id ? { ...item, completed: !task.completed } : item
    ))
  }

  const deleteTask = async (id) => {
    const { error } = await supabase.from('tasks').delete().eq('id', id)
    if (error) return reportError(error)
    setTasks(current => current.filter(task => task.id !== id))
  }

  // Note Handlers
  const handleAddNote = async ({ title, text }) => {
    const { data, error } = await supabase
      .from('notes')
      .insert({ title, text })
      .select()
      .single()
    if (error) {
      reportError(error)
      return false
    }
    setNotes(current => [...current, data])
    return true
  }

  const updateNote = async (id, changes) => {
    const { data, error } = await supabase
      .from('notes')
      .update(changes)
      .eq('id', id)
      .select()
      .single()
    if (error) {
      reportError(error)
      return false
    }
    setNotes(current => current.map(note => note.id === id ? data : note))
    return true
  }

  const deleteNote = async (id) => {
    const { error } = await supabase.from('notes').delete().eq('id', id)
    if (error) return reportError(error)
    setNotes(current => current.filter(note => note.id !== id))
  }

  // Account Handlers
  const handleSaveAccount = async (account) => {
    if (account.id) {
      const { data, error } = await supabase
        .from('accounts')
        .update(toAccountRow(account))
        .eq('id', account.id)
        .select()
        .single()
      if (error) return reportError(error)
      setAccounts(current => current.map(item =>
        item.id === account.id ? toAccount(data) : item
      ))
      return
    }

    const { data, error } = await supabase
      .from('accounts')
      .insert(toAccountRow(account))
      .select()
      .single()
    if (error) return reportError(error)
    setAccounts(current => [...current, toAccount(data)])
  }

  const deleteAccount = async (id) => {
    const { error } = await supabase.from('accounts').delete().eq('id', id)
    if (error) return reportError(error)
    setAccounts(current => current.filter(account => account.id !== id))
  }

  // Expense Handlers
  const handleAddExpenses = async (newExpenses) => {
    const { data, error } = await supabase
      .from('expenses')
      .insert(newExpenses)
      .select()
    if (error) {
      reportError(error)
      return false
    }
    setExpenses(current => [...current, ...data])
    return true
  }

  const updateExpense = async (id, changes) => {
    const { data, error } = await supabase
      .from('expenses')
      .update(changes)
      .eq('id', id)
      .select()
      .single()
    if (error) {
      reportError(error)
      return false
    }
    setExpenses(current => current.map(expense => expense.id === id ? data : expense))
    return true
  }

  const deleteExpense = async (id) => {
    const { error } = await supabase.from('expenses').delete().eq('id', id)
    if (error) return reportError(error)
    setExpenses(current => current.filter(expense => expense.id !== id))
  }

  const handleAddLink = async (link) => {
    const { data, error } = await supabase
      .from('links')
      .insert(link)
      .select()
      .single()
    if (error) {
      reportError(error)
      return false
    }
    setLinks(current => [data, ...current])
    return true
  }

  const updateLink = async (id, changes) => {
    const { data, error } = await supabase
      .from('links')
      .update(changes)
      .eq('id', id)
      .select()
      .single()
    if (error) {
      reportError(error)
      return false
    }
    setLinks(current => current.map(link => link.id === id ? data : link))
    return true
  }

  const deleteLink = async (id) => {
    const { error } = await supabase.from('links').delete().eq('id', id)
    if (error) return reportError(error)
    setLinks(current => current.filter(link => link.id !== id))
  }

  const handleAddBlock = async (block) => {
    const { data, error } = await supabase
      .from('schedule_blocks')
      .insert(block)
      .select()
      .single()
    if (error) {
      reportError(error)
      return false
    }
    setScheduleBlocks(current => [...current, data])
    return true
  }

  const updateBlock = async (id, changes) => {
    const { data, error } = await supabase
      .from('schedule_blocks')
      .update(changes)
      .eq('id', id)
      .select()
      .single()
    if (error) {
      reportError(error)
      return false
    }
    setScheduleBlocks(current => current.map(block => block.id === id ? data : block))
    return true
  }

  const deleteBlock = async (id) => {
    const { error } = await supabase.from('schedule_blocks').delete().eq('id', id)
    if (error) return reportError(error)
    setScheduleBlocks(current => current.filter(block => block.id !== id))
  }

  const handleAddCategory = async (name) => {
    const { data, error } = await supabase
      .from('link_categories')
      .insert({ name })
      .select()
      .single()
    if (error) {
      reportError(error)
      return false
    }
    setLinkCategories(current => [...current, data].sort((a, b) => a.name.localeCompare(b.name)))
    return true
  }

  const deleteCategory = async (id) => {
    const { error } = await supabase.from('link_categories').delete().eq('id', id)
    if (error) return reportError(error)
    setLinkCategories(current => current.filter(category => category.id !== id))
    setLinks(current => current.map(link =>
      link.category_id === id ? { ...link, category_id: null } : link
    ))
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    setAccounts([])
    setExpenses([])
    setTasks([])
    setNotes([])
    setLinks([])
    setLinkCategories([])
    setScheduleBlocks([])
    setSyncError('')
  }

  if (!supabase) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <h2>Setup needed</h2>
          <p className="auth-muted">
            Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to your environment variables.
          </p>
        </div>
      </div>
    )
  }

  if (!authReady) {
    return (
      <div className="auth-screen">
        <p className="auth-muted">Loading...</p>
      </div>
    )
  }

  if (!session) {
    return <SignIn />
  }

  if (recoveringPassword) {
    return <SetPassword onDone={() => setRecoveringPassword(false)} />
  }

  const totalTasks = tasks.length
  const completedTasks = tasks.filter(t => t.completed).length
  const pendingTasks = totalTasks - completedTasks
  const remainingBalance = accounts.reduce((sum, account) => sum + Number(account.amount || 0), 0)
  const expensesLeftToPay = leftToPay(inMonth(expenses, toMonthKey(new Date())))
  const plannedToday = scheduleBlocks.filter(block => block.day === (new Date().getDay() + 6) % 7).length

  return (
    <WorkspaceLayout
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      userEmail={session.user.email}
      onSignOut={handleSignOut}
    >
      {syncError && (
        <p className="sync-error">
          Couldn't sync: {syncError}
          <button type="button" onClick={() => setSyncError('')}>Dismiss</button>
        </p>
      )}

      {activeTab === 'Dashboard' && (
        <Dashboard
          totalTasks={totalTasks}
          completedTasks={completedTasks}
          pendingTasks={pendingTasks}
          notesCount={notes.length}
          remainingBalance={remainingBalance}
          expensesLeftToPay={expensesLeftToPay}
          plannedToday={plannedToday}
        />
      )}

      {activeTab === 'Schedule' && (
        <Schedule
          blocks={scheduleBlocks}
          onAddBlock={handleAddBlock}
          onUpdateBlock={updateBlock}
          onDeleteBlock={deleteBlock}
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
          handleAddNote={handleAddNote}
          updateNote={updateNote}
          deleteNote={deleteNote}
        />
      )}

      {activeTab === 'Links' && (
        <Links
          links={links}
          categories={linkCategories}
          onAddLink={handleAddLink}
          onUpdateLink={updateLink}
          onDeleteLink={deleteLink}
          onAddCategory={handleAddCategory}
          onDeleteCategory={deleteCategory}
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

      {activeTab === 'Expenses' && (
        <ExpenseTracker
          expenses={expenses}
          onAddExpenses={handleAddExpenses}
          onUpdateExpense={updateExpense}
          onDeleteExpense={deleteExpense}
        />
      )}
    </WorkspaceLayout>
  )
}

export default App
