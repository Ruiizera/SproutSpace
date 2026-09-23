import './App.css'
import { useState, useEffect } from 'react'
import WorkspaceLayout from './layouts/WorkspaceLayout'
import Dashboard from './components/dashboard/Dashboard'
import TaskList from './features/tasks/TaskList'
import Notes from './features/notes/Notes'
import BudgetTracker from './features/budget/BudgetTracker'

// Helper function to format Date object into YYYY-MM Format
  const getMonthKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  }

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

  // Budget state
  const [transactions, setTransactions] = useState(() => {
    const saved = localStorage.getItem('budget_transactions');
    return saved ? JSON.parse(saved) : [];
  });
  const [itemLabel, setItemLabel] = useState('')
  const [itemAmount, setItemAmount] = useState('')
  const [itemType, setItemType] = useState('Expense')
  const [editingId, setEditingId] = useState(null)

  useEffect(() => {
  localStorage.setItem('budget_transactions', JSON.stringify(transactions));
  }, [transactions]);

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

  const [currentDate, setCurrentDate] = useState(new Date());

  // Derive the active month key (e.g '2026-09')
  const activeMonthKey = getMonthKey(currentDate);

  // Month navigation handlers
  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  // Budget Handlers
  const handleAddOrUpdateTransaction = (e, cutoff) => {
    e.preventDefault()
    if (!itemLabel.trim() || !itemAmount || parseFloat(itemAmount) <= 0) return

    if (editingId) {
      setTransactions(transactions.map(t => 
        t.id === editingId 
          ? { ...t, label: itemLabel, amount: parseFloat(itemAmount), type: itemType } 
          : t
      ))
      setEditingId(null)
    } else {
      setTransactions([
        ...transactions,
        {
          id: Date.now(),
          label: itemLabel,
          amount: parseFloat(itemAmount),
          type: itemType,
          cutoff: cutoff || '15th',
          monthKey : activeMonthKey
        }
      ])
    }

    setItemLabel('')
    setItemAmount('')
    setItemType('Expense')
  }

  const monthlyTransaction = transactions.filter(
    t => (t.monthKey || activeMonthKey) === activeMonthKey
  );

  const startEditTransaction = (item) => {
    setEditingId(item.id)
    setItemLabel(item.label)
    setItemAmount(item.amount)
    setItemType(item.type)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setItemLabel('')
    setItemAmount('')
    setItemType('Expense')
  }

  const duplicateTransaction = (item) => {
    setTransactions([
      ...transactions,
      {
        id: Date.now(),
        label: `${item.label} (Copy)`,
        amount: item.amount,
        type: item.type
      }
    ])
  }

  const deleteTransaction = (id) => {
    setTransactions(transactions.filter(t => t.id !== id))
  }

  // Calculations
  const totalTasks = tasks.length
  const completedTasks = tasks.filter(t => t.completed).length
  const pendingTasks = totalTasks - completedTasks

  const totalIncome = monthlyTransaction
    .filter(t => t.type === 'Income')
    .reduce((acc, curr) => acc + curr.amount, 0)

  const totalExpenses = monthlyTransaction
    .filter(t => t.type === 'Expense')
    .reduce((acc, curr) => acc + curr.amount, 0)

  const totalSavings = monthlyTransaction
    .filter(t => t.type === 'Savings')
    .reduce((acc, curr) => acc + curr.amount, 0)

  const remainingBalance = totalIncome - (totalExpenses + totalSavings)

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
          transactions={monthlyTransaction}
          currentDate={currentDate}
          handlePrevMonth={handlePrevMonth}
          handleNextMonth={handleNextMonth}
          itemLabel={itemLabel}
          setItemLabel={setItemLabel}
          itemAmount={itemAmount}
          setItemAmount={setItemAmount}
          itemType={itemType}
          setItemType={setItemType}
          editingId={editingId}
          handleAddOrUpdateTransaction={handleAddOrUpdateTransaction}
          startEditTransaction={startEditTransaction}
          cancelEdit={cancelEdit}
          duplicateTransaction={duplicateTransaction}
          deleteTransaction={deleteTransaction}
          totalIncome={totalIncome}
          totalExpenses={totalExpenses}
          totalSavings={totalSavings}
          remainingBalance={remainingBalance}
        />
      )}
    </WorkspaceLayout>
  )
}

export default App