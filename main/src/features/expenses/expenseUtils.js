export const CUTOFFS = [15, 30]

const pad = (number) => String(number).padStart(2, '0')

export const toMonthKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`

export const parseMonthKey = (key) => {
  const [year, month] = key.split('-').map(Number)
  return { year, monthIndex: month - 1 }
}

export const shiftMonth = (key, delta) => {
  const { year, monthIndex } = parseMonthKey(key)
  return toMonthKey(new Date(year, monthIndex + delta, 1))
}

// The "30th" cutoff falls on the last day of shorter months (e.g. Feb 28).
export const cutoffDay = (key, cutoff) => {
  if (cutoff === 15) return 15
  const { year, monthIndex } = parseMonthKey(key)
  return Math.min(30, new Date(year, monthIndex + 1, 0).getDate())
}

export const dueDateFor = (key, cutoff) => `${key}-${pad(cutoffDay(key, cutoff))}`

export const isValidDueDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

export const formatDueDate = (value) => {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric'
  })
}

export const cutoffOf = (expense) => (Number(expense.due_date.slice(8, 10)) <= 15 ? 15 : 30)

export const inMonth = (expenses, key) => expenses.filter(expense => expense.due_date.startsWith(key))

export const sumAmounts = (list) => list.reduce((sum, expense) => sum + Number(expense.amount || 0), 0)

export const leftToPay = (list) => sumAmounts(list.filter(expense => !expense.paid))

export const formatPeso = (amount) => `₱${Number(amount).toLocaleString()}`
