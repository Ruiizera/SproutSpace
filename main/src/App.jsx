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
import Links from './features/links/Links'
import Schedule from './features/schedule/Schedule'
import PinLock from './features/privacy/PinLock'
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

const toEntry = (row) => ({
  id: row.id,
  accountId: row.account_id,
  accountName: row.account_name,
  accountDescription: row.account_description || '',
  amount: Number(row.amount),
  createdAt: row.created_at
})

const historyTableSetup =
  'Run main/supabase/account_entries.sql in the Supabase SQL editor, then refresh.'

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
  const [accountEntries, setAccountEntries] = useState([])
  const [expenses, setExpenses] = useState([])
  const [habits, setHabits] = useState([])
  const [habitLogs, setHabitLogs] = useState([])
  const [moods, setMoods] = useState([])
  const [moodLogs, setMoodLogs] = useState([])
  const [sleepLogs, setSleepLogs] = useState([])
  const [links, setLinks] = useState([])
  const [linkCategories, setLinkCategories] = useState([])
  const [scheduleBlocks, setScheduleBlocks] = useState([])
  const [unlockedTab, setUnlockedTab] = useState(null)
  const [pinPromptOpen, setPinPromptOpen] = useState(false)

  useEffect(() => {
    if (!supabase) return

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setAuthReady(true)
    })

    const { data } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession)
      if (event === 'PASSWORD_RECOVERY') setRecoveringPassword(true)
      if (!newSession) {
        setUnlockedTab(null)
        setPinPromptOpen(false)
      }
    })

    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user?.id
  const moneyUnlocked = unlockedTab === activeTab

  const selectTab = (tab) => {
    setPinPromptOpen(false)
    if (tab !== activeTab) setUnlockedTab(null)
    setActiveTab(tab)
  }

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
        sleepLogsResult,
        categoriesResult,
        linksResult,
        scheduleResult,
        entriesResult
      ] = await Promise.all([
        supabase.from('accounts').select('*').order('created_at'),
        supabase.from('tasks').select('*').order('created_at'),
        supabase.from('notes').select('*').order('created_at'),
        supabase.from('expenses').select('*').order('created_at'),
        supabase.from('habits').select('*').order('created_at'),
        supabase.from('habit_logs').select('*'),
        supabase.from('moods').select('*').order('created_at'),
        supabase.from('mood_logs').select('*'),
        supabase.from('sleep_logs').select('*'),
        supabase.from('link_categories').select('*').order('name'),
        supabase.from('links').select('*').order('created_at', { ascending: false }),
        supabase.from('schedule_blocks').select('*').order('day').order('start_time'),
        supabase.from('account_entries').select('*').order('created_at', { ascending: false })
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

      if (entriesResult.error) {
        const message = /account_entries/i.test(entriesResult.error.message)
          ? `The account history table is not set up yet. ${historyTableSetup}`
          : entriesResult.error.message
        const alreadyReported = expensesResult.error || categoriesResult.error
          || linksResult.error || scheduleResult.error
        if (!alreadyReported) setSyncError(message)
      } else {
        setAccountEntries(entriesResult.data.map(toEntry))
      }
      const habitError = habitsResult.error || habitLogsResult.error || moodsResult.error || moodLogsResult.error || sleepLogsResult.error
      if (habitError) {
        const alreadyReported = expensesResult.error || categoriesResult.error
          || linksResult.error || scheduleResult.error || entriesResult.error
        if (!alreadyReported) setSyncError(habitError.message)
      } else {
        setHabits(habitsResult.data)
        setHabitLogs(habitLogsResult.data)
        setMoods(moodsResult.data)
        setMoodLogs(moodLogsResult.data)
        setSleepLogs(sleepLogsResult.data)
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
      if (error) {
        reportError(error)
        return false
      }
      setAccounts(current => current.map(item =>
        item.id === account.id ? toAccount(data) : item
      ))
      return true
    }

    const { data, error } = await supabase
      .from('accounts')
      .insert(toAccountRow(account))
      .select()
      .single()
    if (error) {
      reportError(error)
      return false
    }
    setAccounts(current => [...current, toAccount(data)])
    return true
  }

  const deleteAccount = async (id) => {
    const { error } = await supabase.from('accounts').delete().eq('id', id)
    if (error) return reportError(error)
    setAccounts(current => current.filter(account => account.id !== id))
  }

  // Adds money onto an account and records it. Editing a balance does not come through here.
  const handleAddAmount = async ({ accountId, name, description, imageDataUrl, amount }) => {
    const value = Math.round(Number(amount) * 100) / 100
    if (!Number.isFinite(value) || value <= 0) {
      reportError({ message: 'Enter an amount greater than zero.' })
      return false
    }

    let savedAccount

    if (accountId) {
      const existing = accounts.find(item => item.id === accountId)
      if (!existing) {
        reportError({ message: 'Choose an account that is still on your list.' })
        return false
      }
      const nextAmount = Math.round((Number(existing.amount) + value) * 100) / 100
      const { data, error } = await supabase
        .from('accounts')
        .update({ amount: nextAmount })
        .eq('id', accountId)
        .select()
        .single()
      if (error) {
        reportError(error)
        return false
      }
      savedAccount = toAccount(data)
      setAccounts(current => current.map(item => item.id === savedAccount.id ? savedAccount : item))
    } else {
      const accountName = (name || '').trim()
      if (!accountName) {
        reportError({ message: 'Enter a name for the new account.' })
        return false
      }
      const { data, error } = await supabase
        .from('accounts')
        .insert({
          name: accountName,
          description: (description || '').trim(),
          image_data_url: imageDataUrl || '',
          amount: value
        })
        .select()
        .single()
      if (error) {
        reportError(error)
        return false
      }
      savedAccount = toAccount(data)
      setAccounts(current => [...current, savedAccount])
    }

    const { data: entry, error: entryError } = await supabase
      .from('account_entries')
      .insert({
        account_id: savedAccount.id,
        account_name: savedAccount.name,
        account_description: savedAccount.description || '',
        amount: value
      })
      .select()
      .single()

    if (entryError) {
      const message = /account_entries/i.test(entryError.message)
        ? `The amount was saved on the account, but history is not set up yet. ${historyTableSetup}`
        : `The amount was saved on the account, but it could not be added to history. ${entryError.message}`
      reportError({ message })
      return true
    }

    setAccountEntries(current => [toEntry(entry), ...current])
    return true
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
    setAccountEntries([])
    setExpenses([])
    setTasks([])
    setNotes([])
    setHabits([])
    setHabitLogs([])
    setMoods([])
    setMoodLogs([])
    setSleepLogs([])
    setLinks([])
    setLinkCategories([])
    setScheduleBlocks([])
    setSyncError('')
    setUnlockedTab(null)
    setPinPromptOpen(false)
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
      setActiveTab={selectTab}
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
        <>
          {pinPromptOpen && !moneyUnlocked && (
            <PinLock
              userId={userId}
              title="Show amounts"
              intro="Enter your PIN to see the money totals."
              onUnlock={() => {
                setUnlockedTab('Dashboard')
                setPinPromptOpen(false)
              }}
              onCancel={() => setPinPromptOpen(false)}
            />
          )}
          <Dashboard
            totalTasks={totalTasks}
            completedTasks={completedTasks}
            pendingTasks={pendingTasks}
            notesCount={notes.length}
            remainingBalance={remainingBalance}
            expensesLeftToPay={expensesLeftToPay}
            plannedToday={plannedToday}
            moneyHidden={!moneyUnlocked}
            moneyPromptOpen={pinPromptOpen && !moneyUnlocked}
            onShowMoney={() => setPinPromptOpen(true)}
            onHideMoney={() => setUnlockedTab(null)}
          />
        </>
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
        moneyUnlocked ? (
          <BudgetTracker
            accounts={accounts}
            entries={accountEntries}
            onSaveAccount={handleSaveAccount}
            onAddAmount={handleAddAmount}
            onDeleteAccount={deleteAccount}
            totalBalance={remainingBalance}
          />
        ) : (
          <PinLock
            userId={userId}
            title="Budget is locked"
            intro="Enter your PIN to see your accounts."
            onUnlock={() => setUnlockedTab('Budget')}
          />
        )
      )}

      {activeTab === 'Expenses' && (
        moneyUnlocked ? (
          <ExpenseTracker
            expenses={expenses}
            onAddExpenses={handleAddExpenses}
            onUpdateExpense={updateExpense}
            onDeleteExpense={deleteExpense}
          />
        ) : (
          <PinLock
            userId={userId}
            title="Expenses are locked"
            intro="Enter your PIN to see your expenses."
            onUnlock={() => setUnlockedTab('Expenses')}
          />
        )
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
