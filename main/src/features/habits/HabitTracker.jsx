import { useEffect, useMemo, useRef, useState } from 'react'
import { parseMonthKey, shiftMonth, toMonthKey } from '../expenses/expenseUtils'

const COLORS = [
  '#c084fc',
  '#38bdf8',
  '#34d399',
  '#fbbf24',
  '#fb7185',
  '#2dd4bf',
  '#f97316',
  '#60a5fa',
  '#f472b6',
  '#a3e635',
  '#e879f9'
]

const pad = (number) => String(number).padStart(2, '0')

const dateOnly = (value) => String(value).slice(0, 10)

const nextColor = (used) => COLORS.find(color => !used.includes(color)) || COLORS[used.length % COLORS.length]

const daysOfMonth = (monthKey) => {
  const { year, monthIndex } = parseMonthKey(monthKey)
  const count = new Date(year, monthIndex + 1, 0).getDate()

  return Array.from({ length: count }, (_, index) => {
    const day = index + 1
    const date = new Date(year, monthIndex, day)
    return {
      day,
      key: `${monthKey}-${pad(day)}`,
      weekday: date.toLocaleDateString(undefined, { weekday: 'short' }),
      label: date.toLocaleDateString(undefined, { month: 'long', day: 'numeric' }),
      isWeekend: date.getDay() === 0 || date.getDay() === 6
    }
  })
}

function ColorPicker({ value, onChange }) {
  return (
    <div className="habit-colors" role="radiogroup" aria-label="Color">
      {COLORS.map(color => (
        <button
          key={color}
          type="button"
          role="radio"
          aria-checked={value === color}
          aria-label={`Color ${color}`}
          className={`habit-swatch ${value === color ? 'is-selected' : ''}`}
          style={{ backgroundColor: color }}
          onClick={() => onChange(color)}
        />
      ))}
    </div>
  )
}

function EntryForm({ title, hint, placeholder, submitLabel, names, usedColors, onAdd }) {
  const [name, setName] = useState('')
  const [picked, setPicked] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const color = picked && COLORS.includes(picked) ? picked : nextColor(usedColors)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Enter a name.')
      return
    }
    if (trimmed.length > 40) {
      setError('Use 40 characters or fewer.')
      return
    }
    if (names.some(item => item.toLowerCase() === trimmed.toLowerCase())) {
      setError('That name is already on the tracker.')
      return
    }
    if (!COLORS.includes(color)) {
      setError('Pick a color.')
      return
    }

    setSaving(true)
    setError('')
    const saved = await onAdd(trimmed, color)
    setSaving(false)
    if (!saved) return
    setName('')
    setPicked(null)
  }

  return (
    <div className="habit-add-card">
      <h3>{title}</h3>
      <p className="habit-card-hint">{hint}</p>
      <form className="habit-add-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={name}
          maxLength={40}
          placeholder={placeholder}
          aria-label={title}
          onChange={(event) => {
            setName(event.target.value)
            if (error) setError('')
          }}
        />
        <ColorPicker
          value={color}
          onChange={setPicked}
        />
        <button type="submit" disabled={saving}>{saving ? 'Adding...' : submitLabel}</button>
      </form>
      {error && <p className="habit-form-error">{error}</p>}
    </div>
  )
}

function TrackCell({ marked, color, label, onClick }) {
  return (
    <button
      type="button"
      className={`habit-cell ${marked ? 'is-marked' : ''}`}
      style={marked ? { backgroundColor: color, borderColor: color } : undefined}
      aria-pressed={marked}
      aria-label={label}
      onClick={onClick}
    >
      {marked ? '✓' : ''}
    </button>
  )
}

const formatHours = (hours) => String(Math.round(Number(hours) * 100) / 100)

const formatAverage = (hours) => {
  const rounded = Math.round(Number(hours) * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

function SleepCell({ hours, label, onSave }) {
  const savedText = Number.isFinite(hours) ? formatHours(hours) : ''
  const [draft, setDraft] = useState(null)
  const [invalid, setInvalid] = useState(false)
  const value = draft ?? savedText

  const commit = async (raw) => {
    const trimmed = String(raw ?? '').trim()
    if (!trimmed) {
      setInvalid(false)
      if (!savedText) {
        setDraft(null)
        return
      }
      const saved = await onSave(null)
      if (saved) setDraft(null)
      else setDraft(savedText)
      return
    }

    const parsed = Number(trimmed)
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 24) {
      setDraft(trimmed)
      setInvalid(true)
      return
    }

    const rounded = Math.round(parsed * 100) / 100
    setInvalid(false)
    if (savedText && Number(savedText) === rounded) {
      setDraft(null)
      return
    }
    const saved = await onSave(rounded)
    if (saved) setDraft(null)
    else setDraft(savedText)
  }

  return (
    <input
      type="number"
      className={`sleep-hours ${invalid ? 'is-invalid' : ''}`}
      min="0"
      max="24"
      step="0.5"
      inputMode="decimal"
      aria-label={label}
      aria-invalid={invalid}
      title={invalid ? 'Enter 0 to 24 hours.' : 'Hours of sleep'}
      value={value}
      onChange={(event) => {
        setDraft(event.target.value)
        if (invalid) setInvalid(false)
      }}
      onBlur={(event) => commit(event.currentTarget.value)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
      }}
      onWheel={(event) => event.currentTarget.blur()}
    />
  )
}

export default function HabitTracker({
  habits,
  habitLogs,
  moods,
  moodLogs,
  sleepLogs,
  onAddHabit,
  onDeleteHabit,
  onToggleHabit,
  onAddMood,
  onDeleteMood,
  onSetMood,
  onSetSleep
}) {
  const currentMonth = toMonthKey(new Date())
  const todayKey = `${currentMonth}-${pad(new Date().getDate())}`
  const [monthKey, setMonthKey] = useState(currentMonth)
  const scrollerRef = useRef(null)
  const todayRef = useRef(null)
  const busy = useRef(new Set())

  const { year, monthIndex } = parseMonthKey(monthKey)
  const monthLabel = new Date(year, monthIndex, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric'
  })
  const days = useMemo(() => daysOfMonth(monthKey), [monthKey])

  const doneKeys = useMemo(() => {
    const keys = new Set()
    habitLogs.forEach(log => keys.add(`${log.habit_id}:${dateOnly(log.log_date)}`))
    return keys
  }, [habitLogs])

  const moodByDate = useMemo(() => {
    const map = new Map()
    moodLogs.forEach(log => map.set(dateOnly(log.log_date), log.mood_id))
    return map
  }, [moodLogs])

  const sleepByDate = useMemo(() => {
    const map = new Map()
    sleepLogs.forEach(log => map.set(dateOnly(log.log_date), Number(log.hours)))
    return map
  }, [sleepLogs])

  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    const row = monthKey === currentMonth ? todayRef.current : null
    if (!row) {
      scroller.scrollTop = 0
      return
    }
    const top = row.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop
    scroller.scrollTop = Math.max(0, top - scroller.clientHeight / 2)
  }, [monthKey, currentMonth])

  const runOnce = async (key, action) => {
    if (busy.current.has(key)) return false
    busy.current.add(key)
    try {
      return await action()
    } finally {
      busy.current.delete(key)
    }
  }

  const monthPrefix = `${monthKey}-`
  const habitsToday = habits.filter(habit => doneKeys.has(`${habit.id}:${todayKey}`)).length
  const todayMood = moods.find(mood => mood.id === moodByDate.get(todayKey))
  const todaySleep = sleepByDate.has(todayKey) ? sleepByDate.get(todayKey) : null
  const monthSleep = days
    .map(day => sleepByDate.get(day.key))
    .filter(hours => Number.isFinite(hours))
  const sleepAverage = monthSleep.length
    ? monthSleep.reduce((sum, hours) => sum + hours, 0) / monthSleep.length
    : null

  const habitNames = useMemo(() => habits.map(habit => habit.name), [habits])
  const moodNames = useMemo(() => moods.map(mood => mood.name), [moods])
  const trackerColors = useMemo(
    () => [...habits.map(habit => habit.color), ...moods.map(mood => mood.color)],
    [habits, moods]
  )

  const removeEntry = (name, onDelete, id) => {
    if (window.confirm(`Delete ${name}? This removes it from every month.`)) onDelete(id)
  }

  return (
    <div className="habits-view">
      <h2>Habit Tracker</h2>
      <p className="subtitle">
        Habits line up by month, each with its own color. Moods follow, then hours of sleep.
      </p>

      <div className="month-nav">
        <button
          type="button"
          className="month-nav-btn"
          onClick={() => setMonthKey(key => shiftMonth(key, -1))}
          aria-label="Previous month"
        >
          ‹
        </button>
        <span className="month-label">{monthLabel}</span>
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

      <p className="habit-progress">
        Today: {habitsToday} of {habits.length} {habits.length === 1 ? 'habit' : 'habits'}
        {moods.length > 0 && (todayMood ? ` · ${todayMood.name}` : ' · no mood yet')}
        {todaySleep == null ? ' · no sleep logged' : ` · ${formatHours(todaySleep)} hrs sleep`}
      </p>

      <div className="habit-add-grid">
        <EntryForm
          title="Add a habit"
          hint="A new habit shows up in every month. Click a day to mark it done."
          placeholder="Drink water, Read, Stretch"
          submitLabel="Add habit"
          names={habitNames}
          usedColors={trackerColors}
          onAdd={onAddHabit}
        />
        <EntryForm
          title="Add a mood"
          hint="Moods come after your habits. One mood per day — click again to clear it."
          placeholder="Calm, Tired, Proud"
          submitLabel="Add mood"
          names={moodNames}
          usedColors={trackerColors}
          onAdd={onAddMood}
        />
      </div>

      <div className="habit-grid-scroll" ref={scrollerRef}>
          <table className="habit-grid">
            <thead>
              <tr>
                <th className="habit-date-cell" scope="col">Date</th>
                {habits.map(habit => {
                  const count = habitLogs.filter(log =>
                    log.habit_id === habit.id && dateOnly(log.log_date).startsWith(monthPrefix)
                  ).length
                  return (
                    <th key={habit.id} scope="col" style={{ '--habit-color': habit.color }}>
                      <div className="habit-col">
                        <span className="habit-col-name">{habit.name}</span>
                        <span className="habit-col-count" title={`${count} days this month`}>{count}</span>
                        <button
                          type="button"
                          className="habit-col-remove"
                          aria-label={`Delete ${habit.name}`}
                          onClick={() => removeEntry(habit.name, onDeleteHabit, habit.id)}
                        >
                          ×
                        </button>
                      </div>
                    </th>
                  )
                })}
                {moods.map((mood, index) => {
                  const count = moodLogs.filter(log =>
                    log.mood_id === mood.id && dateOnly(log.log_date).startsWith(monthPrefix)
                  ).length
                  return (
                    <th
                      key={mood.id}
                      scope="col"
                      className={index === 0 ? 'is-mood-start' : undefined}
                      style={{ '--habit-color': mood.color }}
                    >
                      <div className="habit-col">
                        {index === 0 && <span className="habit-group-label">Moods</span>}
                        <span className="habit-col-name">{mood.name}</span>
                        <span className="habit-col-count" title={`${count} days this month`}>{count}</span>
                        <button
                          type="button"
                          className="habit-col-remove"
                          aria-label={`Delete ${mood.name}`}
                          onClick={() => removeEntry(mood.name, onDeleteMood, mood.id)}
                        >
                          ×
                        </button>
                      </div>
                    </th>
                  )
                })}
                <th className="is-sleep-start" scope="col" style={{ '--habit-color': '#818cf8' }}>
                  <div className="habit-col">
                    <span className="habit-group-label">Sleep</span>
                    <span className="habit-col-name">Hours</span>
                    <span
                      className="habit-col-count"
                      title={sleepAverage == null ? 'No sleep logged this month' : 'Average hours this month'}
                    >
                      {sleepAverage == null ? '—' : formatAverage(sleepAverage)}
                    </span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {days.map(day => (
                <tr
                  key={day.key}
                  ref={day.key === todayKey ? todayRef : undefined}
                  className={day.key === todayKey ? 'is-today' : undefined}
                >
                  <th scope="row" className={`habit-date-cell ${day.isWeekend ? 'is-weekend' : ''}`}>
                    <span className="habit-day-num">{day.day}</span>
                    <span className="habit-weekday">{day.weekday}</span>
                    {day.key === todayKey && <span className="habit-today-tag">Today</span>}
                  </th>
                  {habits.map(habit => (
                    <td key={habit.id}>
                      <TrackCell
                        marked={doneKeys.has(`${habit.id}:${day.key}`)}
                        color={habit.color}
                        label={`${habit.name} on ${day.label}`}
                        onClick={() => runOnce(`${habit.id}:${day.key}`, () => onToggleHabit(habit.id, day.key))}
                      />
                    </td>
                  ))}
                  {moods.map((mood, index) => (
                    <td key={mood.id} className={index === 0 ? 'is-mood-start' : undefined}>
                      <TrackCell
                        marked={moodByDate.get(day.key) === mood.id}
                        color={mood.color}
                        label={`${mood.name} on ${day.label}`}
                        onClick={() => runOnce(`mood:${day.key}`, () => onSetMood(mood.id, day.key))}
                      />
                    </td>
                  ))}
                  <td className="is-sleep-start">
                    <SleepCell
                      hours={sleepByDate.has(day.key) ? sleepByDate.get(day.key) : null}
                      label={`Hours of sleep on ${day.label}`}
                      onSave={(hours) => runOnce(`sleep:${day.key}`, () => onSetSleep(day.key, hours))}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
    </div>
  )
}
