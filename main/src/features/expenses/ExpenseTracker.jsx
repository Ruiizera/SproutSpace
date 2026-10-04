import { useEffect, useState } from 'react'
import {
  CUTOFFS,
  toMonthKey,
  parseMonthKey,
  shiftMonth,
  cutoffDay,
  dueDateFor,
  isValidDueDate,
  formatDueDate,
  cutoffOf,
  inMonth,
  sumAmounts,
  leftToPay,
  formatPeso
} from './expenseUtils'

const isSameExpense = (a, b) =>
  a.name.trim().toLowerCase() === b.name.trim().toLowerCase() && cutoffOf(a) === cutoffOf(b)

function ExpenseItem({ expense, onUpdateExpense, onDeleteExpense }) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState('')

  const startEdit = () => {
    setName(expense.name)
    setAmount(String(expense.amount))
    setDueDate(expense.due_date.slice(0, 10))
    setEditing(true)
  }

  const handleSave = async (event) => {
    event.preventDefault()
    const value = parseFloat(amount)
    if (!name.trim() || Number.isNaN(value) || !isValidDueDate(dueDate)) return

    const saved = await onUpdateExpense(expense.id, {
      name: name.trim(),
      amount: value,
      due_date: dueDate
    })
    if (saved) setEditing(false)
  }

  if (editing) {
    return (
      <li className="expense-item">
        <form
          className="expense-form"
          onSubmit={handleSave}
          onKeyDown={(event) => event.key === 'Escape' && setEditing(false)}
        >
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-label="Expense name"
            autoFocus
          />
          <input
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            aria-label="Amount"
          />
          <input
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            aria-label="Due date"
            required
          />
          <button type="submit">Save</button>
          <button type="button" className="account-cancel-btn" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </form>
      </li>
    )
  }

  return (
    <li className={`expense-item ${expense.paid ? 'is-paid' : ''}`}>
      <label className="expense-row">
        <input
          type="checkbox"
          checked={expense.paid}
          onChange={() => onUpdateExpense(expense.id, { paid: !expense.paid })}
        />
        <span className="expense-copy">
          <span className="expense-name">{expense.name}</span>
          <span className="expense-due">Due {formatDueDate(expense.due_date)}</span>
        </span>
      </label>
      <span className="expense-amount">{formatPeso(expense.amount)}</span>
      <div className="expense-actions">
        <button type="button" onClick={startEdit} aria-label={`Edit ${expense.name}`}>
          Edit
        </button>
        <button
          type="button"
          className="delete-btn"
          onClick={() => onDeleteExpense(expense.id)}
          aria-label={`Delete ${expense.name}`}
        >
          Delete
        </button>
      </div>
    </li>
  )
}

function CutoffCard({ monthKey, cutoff, expenses, onAddExpenses, onUpdateExpense, onDeleteExpense }) {
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState(() => dueDateFor(monthKey, cutoff))

  useEffect(() => {
    setDueDate(dueDateFor(monthKey, cutoff))
  }, [monthKey, cutoff])

  const { year, monthIndex } = parseMonthKey(monthKey)
  const dateLabel = new Date(year, monthIndex, cutoffDay(monthKey, cutoff)).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric'
  })

  const handleSubmit = async (event) => {
    event.preventDefault()
    const value = parseFloat(amount)
    if (!name.trim() || Number.isNaN(value) || !isValidDueDate(dueDate)) return

    const saved = await onAddExpenses([{
      name: name.trim(),
      amount: value,
      due_date: dueDate
    }])
    if (saved) {
      setName('')
      setAmount('')
      setDueDate(dueDateFor(monthKey, cutoff))
    }
  }

  return (
    <section className="cutoff-card">
      <header className="cutoff-card-header">
        <div>
          <h3>{cutoff === 15 ? '15th' : '30th'} cutoff</h3>
          <span className="cutoff-date">Due {dateLabel}</span>
        </div>
        <div className="cutoff-total">
          <span>{formatPeso(sumAmounts(expenses))}</span>
          <small>{formatPeso(leftToPay(expenses))} left to pay</small>
        </div>
      </header>

      {expenses.length === 0 ? (
        <p className="budget-empty">No expenses for this cutoff yet.</p>
      ) : (
        <ul className="expense-list">
          {expenses.map(expense => (
            <ExpenseItem
              key={expense.id}
              expense={expense}
              onUpdateExpense={onUpdateExpense}
              onDeleteExpense={onDeleteExpense}
            />
          ))}
        </ul>
      )}

      <form className="expense-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Expense (e.g. Netflix, Credit card)"
        />
        <input
          type="number"
          step="0.01"
          min="0"
          inputMode="decimal"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          placeholder="Amount"
        />
        <input
          type="date"
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
          aria-label="Due date"
          required
        />
        <button type="submit">Add</button>
      </form>
    </section>
  )
}

export default function ExpenseTracker({ expenses, onAddExpenses, onUpdateExpense, onDeleteExpense }) {
  const currentMonth = toMonthKey(new Date())
  const [monthKey, setMonthKey] = useState(currentMonth)
  const [copying, setCopying] = useState(false)

  const monthName = (key, options) => {
    const { year, monthIndex } = parseMonthKey(key)
    return new Date(year, monthIndex, 1).toLocaleDateString(undefined, options)
  }

  const monthExpenses = inMonth(expenses, monthKey)
  const total = sumAmounts(monthExpenses)
  const paid = total - leftToPay(monthExpenses)

  const previousMonth = shiftMonth(monthKey, -1)
  const toCopy = inMonth(expenses, previousMonth)
    .filter(previous => !monthExpenses.some(expense => isSameExpense(expense, previous)))

  const copyPreviousMonth = async () => {
    setCopying(true)
    await onAddExpenses(toCopy.map(expense => ({
      name: expense.name,
      amount: Number(expense.amount),
      due_date: dueDateFor(monthKey, cutoffOf(expense))
    })))
    setCopying(false)
  }

  return (
    <div className="expenses-view">
      <h2>Expenses</h2>
      <p className="subtitle">Plan what you need to pay every 15th and 30th.</p>

      <div className="month-nav">
        <button
          type="button"
          className="month-nav-btn"
          onClick={() => setMonthKey(key => shiftMonth(key, -1))}
          aria-label="Previous month"
        >
          ‹
        </button>
        <span className="month-label">{monthName(monthKey, { month: 'long', year: 'numeric' })}</span>
        <button
          type="button"
          className="month-nav-btn"
          onClick={() => setMonthKey(key => shiftMonth(key, 1))}
          aria-label="Next month"
        >
          ›
        </button>
        {monthKey !== currentMonth && (
          <button type="button" className="month-today-btn" onClick={() => setMonthKey(currentMonth)}>
            This month
          </button>
        )}
      </div>

      {toCopy.length > 0 && (
        <button
          type="button"
          className="expense-copy-btn"
          onClick={copyPreviousMonth}
          disabled={copying}
        >
          {copying
            ? 'Copying...'
            : `Copy ${toCopy.length} ${toCopy.length === 1 ? 'expense' : 'expenses'} from ${monthName(previousMonth, { month: 'long' })}`}
        </button>
      )}

      <div className="stats-grid expense-summary">
        <div className="stat-card">
          <span className="stat-label">Total this month</span>
          <span className="stat-value">{formatPeso(total)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Paid</span>
          <span className="stat-value success">{formatPeso(paid)}</span>
        </div>
        <div className="stat-card highlight">
          <span className="stat-label">Left to pay</span>
          <span className="stat-value">{formatPeso(total - paid)}</span>
        </div>
      </div>

      <div className="cutoff-grid">
        {CUTOFFS.map(cutoff => (
          <CutoffCard
            key={cutoff}
            monthKey={monthKey}
            cutoff={cutoff}
            expenses={monthExpenses.filter(expense => cutoffOf(expense) === cutoff)}
            onAddExpenses={onAddExpenses}
            onUpdateExpense={onUpdateExpense}
            onDeleteExpense={onDeleteExpense}
          />
        ))}
      </div>
    </div>
  )
}
