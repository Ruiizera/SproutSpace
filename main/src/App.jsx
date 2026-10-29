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
import HabitTracker from './features/habits/HabitTracker'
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
  const [habits, setHabits] = useState([])
  const [habitLogs, setHabitLogs] = useState([])
  const [moods, setMoods] = useState([])
  const [moodLogs, setMoodLogs] = useState([])
  const [sleepLogs, setSleepLogs] = useState([])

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

      const [
        accountsResult,
        tasksResult,
        notesResult,
        expensesResult,
        habitsResult,
        habitLogsResult,
        moodsResult,
        moodLogsResult,
        sleepLogsResult
      ] = await Promise.all([
        supabase.from('accounts').select('*').order('created_at'),
        supabase.from('tasks').select('*').order('created_at'),
        supabase.from('notes').select('*').order('created_at'),
        supabase.from('expenses').select('*').order('created_at'),
        supabase.from('habits').select('*').order('created_at'),
        supabase.from('habit_logs').select('*'),
        supabase.from('moods').select('*').order('created_at'),
        supabase.from('mood_logs').select('*'),
        supabase.from('sleep_logs').select('*')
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
        return
      }
      setExpenses(expensesResult.data)

      const habitError = habitsResult.error || habitLogsResult.error || moodsResult.error || moodLogsResult.error || sleepLogsResult.error
      if (habitError) {
        setSyncError(habitError.message)
        return
      }
      setHabits(habitsResult.data)
      setHabitLogs(habitLogsResult.data)
      setMoods(moodsResult.data)
      setMoodLogs(moodLogsResult.data)
      setSleepLogs(sleepLogsResult.data)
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

  const duplicateMessage = (error) =>
    error.code === '23505' ? { message: 'That name is already on the tracker.' } : error

  const handleAddHabit = async (name, color) => {
    const { data, error } = await supabase
      .from('habits')
      .insert({ name, color })
      .select()
      .single()
    if (error) {
      reportError(duplicateMessage(error))
      return false
    }
    setHabits(current => [...current, data])
    return true
  }

  const deleteHabit = async (id) => {
    const { error } = await supabase.from('habits').delete().eq('id', id)
    if (error) return reportError(error)
    setHabits(current => current.filter(habit => habit.id !== id))
    setHabitLogs(current => current.filter(log => log.habit_id !== id))
  }

  const toggleHabit = async (habitId, logDate) => {
    const existing = habitLogs.find(log => log.habit_id === habitId && String(log.log_date).slice(0, 10) === logDate)
    if (existing) {
      const { error } = await supabase.from('habit_logs').delete().eq('id', existing.id)
      if (error) return reportError(error)
      setHabitLogs(current => current.filter(log => log.id !== existing.id))
      return
    }

    const { data, error } = await supabase
      .from('habit_logs')
      .insert({ habit_id: habitId, log_date: logDate })
      .select()
      .single()
    if (error) return reportError(error)
    setHabitLogs(current => [...current, data])
  }

  const handleAddMood = async (name, color) => {
    const { data, error } = await supabase
      .from('moods')
      .insert({ name, color })
      .select()
      .single()
    if (error) {
      reportError(duplicateMessage(error))
      return false
    }
    setMoods(current => [...current, data])
    return true
  }

  const deleteMood = async (id) => {
    const { error } = await supabase.from('moods').delete().eq('id', id)
    if (error) return reportError(error)
    setMoods(current => current.filter(mood => mood.id !== id))
    setMoodLogs(current => current.filter(log => log.mood_id !== id))
  }

  const setMoodForDate = async (moodId, logDate) => {
    const existing = moodLogs.find(log => String(log.log_date).slice(0, 10) === logDate)
    if (existing?.mood_id === moodId) {
      const { error } = await supabase.from('mood_logs').delete().eq('id', existing.id)
      if (error) return reportError(error)
      setMoodLogs(current => current.filter(log => log.id !== existing.id))
      return
    }

    if (existing) {
      const { data, error } = await supabase
        .from('mood_logs')
        .update({ mood_id: moodId })
        .eq('id', existing.id)
        .select()
        .single()
      if (error) return reportError(error)
      setMoodLogs(current => current.map(log => log.id === existing.id ? data : log))
      return
    }

    const { data, error } = await supabase
      .from('mood_logs')
      .insert({ mood_id: moodId, log_date: logDate })
      .select()
      .single()
    if (error) return reportError(error)
    setMoodLogs(current => [...current, data])
  }

  const setSleepHours = async (logDate, hours) => {
    const existing = sleepLogs.find(log => String(log.log_date).slice(0, 10) === logDate)
    if (hours == null) {
      if (!existing) return true
      const { error } = await supabase.from('sleep_logs').delete().eq('id', existing.id)
      if (error) {
        reportError(error)
        return false
      }
      setSleepLogs(current => current.filter(log => log.id !== existing.id))
      return true
    }

    if (existing) {
      const { data, error } = await supabase
        .from('sleep_logs')
        .update({ hours })
        .eq('id', existing.id)
        .select()
        .single()
      if (error) {
        reportError(error)
        return false
      }
      setSleepLogs(current => current.map(log => log.id === existing.id ? data : log))
      return true
    }

    const { data, error } = await supabase
      .from('sleep_logs')
      .insert({ log_date: logDate, hours })
      .select()
      .single()
    if (error) {
      reportError(error)
      return false
    }
    setSleepLogs(current => [...current, data])
    return true
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    setAccounts([])
    setExpenses([])
    setTasks([])
    setNotes([])
    setHabits([])
    setHabitLogs([])
    setMoods([])
    setMoodLogs([])
    setSleepLogs([])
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

      {activeTab === 'Habits' && (
        <HabitTracker
          habits={habits}
          habitLogs={habitLogs}
          moods={moods}
          moodLogs={moodLogs}
          sleepLogs={sleepLogs}
          onAddHabit={handleAddHabit}
          onDeleteHabit={deleteHabit}
          onToggleHabit={toggleHabit}
          onAddMood={handleAddMood}
          onDeleteMood={deleteMood}
          onSetMood={setMoodForDate}
          onSetSleep={setSleepHours}
        />
      )}
    </WorkspaceLayout>
  )
}

export default App
