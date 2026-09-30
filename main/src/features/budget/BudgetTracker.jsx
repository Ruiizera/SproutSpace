import { useState } from 'react'

const emptyForm = {
  name: '',
  description: '',
  amount: '',
  imageDataUrl: ''
}

function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    const objectUrl = URL.createObjectURL(file)

    image.onload = () => {
      const size = 256
      const sourceSize = Math.min(image.width, image.height)
      const sourceX = (image.width - sourceSize) / 2
      const sourceY = (image.height - sourceSize) / 2

      const canvas = document.createElement('canvas')
      canvas.width = size
      canvas.height = size
      const context = canvas.getContext('2d')
      context.drawImage(image, sourceX, sourceY, sourceSize, sourceSize, 0, 0, size, size)
      URL.revokeObjectURL(objectUrl)
      resolve(canvas.toDataURL('image/jpeg', 0.7))
    }

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Could not read image'))
    }

    image.src = objectUrl
  })
}

export default function BudgetTracker({
  accounts = [],
  onSaveAccount,
  onDeleteAccount,
  totalBalance = 0
}) {
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)

  const resetForm = () => {
    setForm(emptyForm)
    setEditingId(null)
  }

  const handleImageChange = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      const imageDataUrl = await resizeImage(file)
      setForm(current => ({ ...current, imageDataUrl }))
    } catch {
      event.target.value = ''
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!form.name.trim() || form.amount === '' || Number.isNaN(parseFloat(form.amount))) return

    onSaveAccount({
      id: editingId,
      name: form.name.trim(),
      description: form.description.trim(),
      imageDataUrl: form.imageDataUrl,
      amount: parseFloat(form.amount)
    })
    resetForm()
  }

  const startEdit = (account) => {
    setEditingId(account.id)
    setForm({
      name: account.name,
      description: account.description || '',
      amount: String(account.amount),
      imageDataUrl: account.imageDataUrl || ''
    })
  }

  return (
    <div className="budget-view">
      <h2>Accounts</h2>
      <p className="subtitle">Track the money you keep in each account.</p>

      <div className="budget-total">
        <span className="budget-total-label">Total in accounts</span>
        <span className={`budget-total-value ${totalBalance < 0 ? 'is-negative' : ''}`}>
          ₱{Number(totalBalance).toLocaleString()}
        </span>
      </div>

      <form className="account-form" onSubmit={handleSubmit}>
        <label className="account-image-picker">
          {form.imageDataUrl ? (
            <img src={form.imageDataUrl} alt="" className="account-image-preview" />
          ) : (
            <span>Add photo</span>
          )}
          <input type="file" accept="image/*" onChange={handleImageChange} />
        </label>

        <div className="account-form-fields">
          <input
            type="text"
            value={form.name}
            onChange={(event) => setForm(current => ({ ...current, name: event.target.value }))}
            placeholder="Account name (e.g. GCash, Bank)"
          />
          <textarea
            value={form.description}
            onChange={(event) => setForm(current => ({ ...current, description: event.target.value }))}
            placeholder="Description"
            rows={2}
          />
          <input
            type="number"
            step="0.01"
            value={form.amount}
            onChange={(event) => setForm(current => ({ ...current, amount: event.target.value }))}
            placeholder="Amount"
          />
          <div className="account-form-actions">
            <button type="submit">{editingId ? 'Update account' : 'Add account'}</button>
            {editingId && (
              <button type="button" className="account-cancel-btn" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </div>
      </form>

      {accounts.length === 0 ? (
        <p className="budget-empty">No accounts yet. Add one to start tracking your money.</p>
      ) : (
        <div className="account-grid">
          {accounts.map(account => (
            <article key={account.id} className="account-card">
              {account.imageDataUrl ? (
                <img src={account.imageDataUrl} alt="" className="account-card-image" />
              ) : (
                <div className="account-card-placeholder" aria-hidden="true">
                  {account.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="account-card-body">
                <h3>{account.name}</h3>
                {account.description ? (
                  <p className="account-card-description">{account.description}</p>
                ) : null}
                <p className={`account-card-amount ${account.amount < 0 ? 'is-negative' : ''}`}>
                  ₱{Number(account.amount).toLocaleString()}
                </p>
              </div>
              <div className="account-card-actions">
                <button type="button" onClick={() => startEdit(account)}>Edit</button>
                <button
                  type="button"
                  className="delete-btn"
                  onClick={() => onDeleteAccount(account.id)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
