export default function TaskList({ tasks, newTask, setNewTask, handleAddTask, toggleTask, deleteTask }) {
  return (
    <div>
      <h2>Tasks</h2>
      <form onSubmit={handleAddTask}>
        <input
          type="text"
          value={newTask}
          onChange={(e) => setNewTask(e.target.value)}
          placeholder="Add a new task"
        />
        <button type="submit">Add Task</button>
      </form>
      <ul>
        {tasks.map(task => (
          <li key={task.id}>
            <span style={{ textDecoration: task.completed ? 'line-through' : 'none' }}>
              {task.text}
            </span>
            <div>
              <button style={{ marginLeft: '10px' }} onClick={() => toggleTask(task.id)}>
                {task.completed ? 'Undo' : 'Done'}
              </button>
              <button style={{ marginLeft: '10px' }} onClick={() => deleteTask(task.id)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}