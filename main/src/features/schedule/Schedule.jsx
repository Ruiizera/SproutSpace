import { useRef, useState } from 'react'

const DAYS = [
  { value: 0, short: 'Mon', label: 'Monday' },
  { value: 1, short: 'Tue', label: 'Tuesday' },
  { value: 2, short: 'Wed', label: 'Wednesday' },
  { value: 3, short: 'Thu', label: 'Thursday' },
  { value: 4, short: 'Fri', label: 'Friday' },
  { value: 5, short: 'Sat', label: 'Saturday' },
  { value: 6, short: 'Sun', label: 'Sunday' }
]

const todayIndex = () => (new Date().getDay() + 6) % 7

const clockToMinutes = (value) => {
  const [hours, minutes] = String(value).slice(0, 5).split(':').map(Number)
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return null
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null
  return hours * 60 + minutes
}

const formatClock = (value) => {
  const total = clockToMinutes(value)
  if (total == null) return ''
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  const period = hours >= 12 ? 'PM' : 'AM'
  const hour12 = hours % 12 || 12
  return `${hour12}:${String(minutes).padStart(2, '0')} ${period}`
}

const formatSpan = (start, end) => {
  const minutes = clockToMinutes(end) - clockToMinutes(start)
  if (!Number.isInteger(minutes) || minutes <= 0) return ''
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (hours && mins) return `${hours}h ${mins}m`
  if (hours) return hours === 1 ? '1 hour' : `${hours} hours`
  return mins === 1 ? '1 min' : `${mins} min`
}

const emptyForm = (day = todayIndex()) => ({
  day: String(day),
  start: '',
  end: '',
  title: ''
})

export default function Schedule({ blocks, onAddBlock, onUpdateBlock, onDeleteBlock }) {
  const titleRef = useRef(null)
  const formRef = useRef(null)
  const [form, setForm] = useState(() => emptyForm())
  const [editingId, setEditingId] = useState(null)
  const [formError, setFormError] = useState('')
  const today = todayIndex()

  const setField = (field) => (event) => {
    setForm(current => ({ ...current, [field]: event.target.value }))
    setFormError('')
  }

  const focusForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    titleRef.current?.focus()
  }

  const planOn = (day) => {
    setEditingId(null)
    setForm(emptyForm(day))
    setFormError('')
    focusForm()
  }

  const startEdit = (block) => {
    setEditingId(block.id)
    setForm({
      day: String(block.day),
      start: String(block.start_time).slice(0, 5),
      end: String(block.end_time).slice(0, 5),
      title: block.title
    })
    setFormError('')
    focusForm()
  }

  const cancelEdit = () => {
    setEditingId(null)
    setForm(emptyForm())
    setFormError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const title = form.title.trim()
    const day = Number(form.day)
    const startMinutes = clockToMinutes(form.start)
    const endMinutes = clockToMinutes(form.end)

    if (!title) {
      setFormError('Write what you need to do.')
      return
    }
    if (title.length > 200) {
      setFormError('Keep it under 200 characters.')
      return
    }
    if (startMinutes == null || endMinutes == null) {
      setFormError('Set a start and end time.')
      return
    }
    if (endMinutes <= startMinutes) {
      setFormError('End time has to be later the same day.')
      return
    }
    if (!DAYS.some(dayOption => dayOption.value === day)) {
      setFormError('Pick a day from Monday to Sunday.')
      return
    }

    const payload = {
      day,
      start_time: form.start,
      end_time: form.end,
      title
    }
    const saved = editingId
      ? await onUpdateBlock(editingId, payload)
      : await onAddBlock(payload)

    if (!saved) return
    setEditingId(null)
    setForm(emptyForm(day))
    setFormError('')
  }

  const planFor = (day) => blocks
    .filter(block => block.day === day)
    .slice()
    .sort((a, b) => String(a.start_time).localeCompare(String(b.start_time))
      || String(a.end_time).localeCompare(String(b.end_time)))

  const todayPlan = planFor(today)
  const todayLabel = DAYS[today].label

  return (
    <div className="schedule-view">
      <div className="schedule-header">
        <div>
          <h2>Schedule</h2>
          <p className="subtitle">Plan Monday through Sunday. Each block repeats every week.</p>
        </div>
      </div>

      <form
        ref={formRef}
        className="schedule-form"
        onSubmit={handleSubmit}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && editingId) cancelEdit()
        }}
      >
        <label className="schedule-field schedule-field-grow">
          <span>{editingId ? 'Update this block' : 'What to do'}</span>
          <input
            ref={titleRef}
            type="text"
            value={form.title}
            onChange={setField('title')}
            placeholder="Study, gym, deep work..."
            maxLength={200}
            aria-label="What to do"
          />
        </label>
        <label className="schedule-field">
          <span>Day</span>
          <select value={form.day} onChange={setField('day')} aria-label="Day">
            {DAYS.map(day => (
              <option key={day.value} value={day.value}>{day.label}</option>
            ))}
          </select>
        </label>
        <label className="schedule-field">
          <span>Start</span>
          <input
            type="time"
            value={form.start}
            onChange={setField('start')}
            aria-label="Start time"
            required
          />
        </label>
        <label className="schedule-field">
          <span>End</span>
          <input
            type="time"
            value={form.end}
            onChange={setField('end')}
            aria-label="End time"
            required
          />
        </label>
        <div className="schedule-form-actions">
          <button type="submit">{editingId ? 'Save' : 'Add to week'}</button>
          {editingId && (
            <button type="button" className="account-cancel-btn" onClick={cancelEdit}>
              Cancel
            </button>
          )}
        </div>
        {formError && <p className="schedule-form-error">{formError}</p>}
      </form>

      <p className="schedule-today-line">
        {todayPlan.length === 0
          ? `Today is ${todayLabel}. Nothing is planned yet.`
          : `Today is ${todayLabel}, with ${todayPlan.length} ${todayPlan.length === 1 ? 'block' : 'blocks'}.`}
      </p>

      <div className="schedule-scroll">
        <div className="schedule-board">
        {DAYS.map(day => {
          const items = planFor(day.value)
          return (
            <section
              key={day.value}
              className={`schedule-day ${day.value === today ? 'is-today' : ''}`}
              aria-label={day.label}
            >
              <header className="schedule-day-head">
                <div>
                  <strong>{day.short}</strong>
                  <span>{day.label}</span>
                </div>
                {day.value === today && <em>Today</em>}
              </header>

              <div className="schedule-day-blocks">
                {items.length === 0 && (
                  <p className="schedule-empty">Nothing planned</p>
                )}
                {items.map(block => (
                  <article
                    key={block.id}
                    className={`schedule-block ${editingId === block.id ? 'is-editing' : ''}`}
                  >
                    <p className="schedule-block-time">
                      {formatClock(block.start_time)} – {formatClock(block.end_time)}
                      <span>{formatSpan(block.start_time, block.end_time)}</span>
                    </p>
                    <p className="schedule-block-title">{block.title}</p>
                    <div className="schedule-block-actions">
                      <button type="button" className="account-cancel-btn" onClick={() => startEdit(block)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="delete-btn"
                        onClick={() => {
                          if (editingId === block.id) cancelEdit()
                          onDeleteBlock(block.id)
                        }}
                        aria-label={`Delete ${block.title}`}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              <button type="button" className="schedule-day-add" onClick={() => planOn(day.value)}>
                Add {day.short}
              </button>
            </section>
          )
        })}
        </div>
      </div>
    </div>
  )
}
