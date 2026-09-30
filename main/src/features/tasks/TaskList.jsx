import { useState } from 'react'

const PRIORITY_OPTIONS = [
  { value: 'Low', label: 'Low', color: '#34a853' },
  { value: 'Medium', label: 'Medium', color: '#f9ab00' },
  { value: 'High', label: 'High', color: '#ea4335' },
]

const FILTER_TABS = ['All', 'Active', 'Completed']

const priorityColor = (priority) =>
  PRIORITY_OPTIONS.find((p) => p.value === priority)?.color || '#f9ab00'

export default function TaskList({ tasks, onAddTask, onToggleTask, onDeleteTask }) {
  const [text, setText] = useState('')
  const [priority, setPriority] = useState('Medium')
  const [filter, setFilter] = useState('All')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!text.trim()) return
    onAddTask(text, priority)
    setText('')
    setPriority('Medium')
  }

  const visibleTasks = tasks.filter((task) => {
    if (filter === 'Active') return !task.completed
    if (filter === 'Completed') return task.completed
    return true
  })

  return (
    <div className="task-list">
      <h2>Tasks</h2>

      <form className="task-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a new task..."
        />
        <select
          className="priority-select"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
        >
          {PRIORITY_OPTIONS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
        <button type="submit" className="add-btn">
          Add Task
        </button>
      </form>

      <div className="filter-tabs">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab}
            className={filter === tab ? 'active' : ''}
            onClick={() => setFilter(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <ul className="task-items">
        {visibleTasks.map((task) => (
          <li key={task.id} className={`task-item ${task.completed ? 'completed' : ''}`}>
            <label className="task-row">
              <input
                type="checkbox"
                checked={task.completed}
                onChange={() => onToggleTask(task.id)}
              />
              <span className="task-text">{task.text}</span>
              <span
                className="priority-badge"
                style={{ backgroundColor: priorityColor(task.priority) }}
              >
                {task.priority}
              </span>
            </label>
            <button
              className="delete-btn"
              onClick={() => onDeleteTask(task.id)}
              aria-label="Delete task"
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
