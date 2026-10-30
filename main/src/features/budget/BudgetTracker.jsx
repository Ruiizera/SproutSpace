import { useRef, useState } from 'react'

const NEW_ACCOUNT = 'new'

const emptyAmount = {
  amount: '',
  accountId: '',
  name: '',
  description: '',
  imageDataUrl: ''
}

const emptyEdit = {
  name: '',
  description: '',
  amount: '',
  imageDataUrl: ''
}

const accountPurpose = (name, description) => {
  const cleanName = (name || '').trim()
  const cleanDescription = (description || '').trim()
  if (cleanName && cleanDescription) return `${cleanName} — ${cleanDescription}`
  return cleanName || cleanDescription || 'Account'
}

const formatPeso = (amount) => `₱${Number(amount).toLocaleString()}`

const formatWhen = (value) => new Date(value).toLocaleString(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit'
})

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
  entries = [],
  onSaveAccount,
  onAddAmount,
  onDeleteAccount,
  totalBalance = 0
}) {
  const fileInputRef = useRef(null)
  const [amountForm, setAmountForm] = useState(emptyAmount)
  const [amountError, setAmountError] = useState('')
  const [savingAmount, setSavingAmount] = useState(false)
  const [editForm, setEditForm] = useState(emptyEdit)
  const [editingId, setEditingId] = useState(null)
  const [savingEdit, setSavingEdit] = useState(false)

  const accountsByPurpose = [...accounts].sort((a, b) =>
    accountPurpose(a.name, a.description).localeCompare(accountPurpose(b.name, b.description))
  )
  const selectedAccountId = amountForm.accountId === NEW_ACCOUNT
    || accounts.some(account => account.id === amountForm.accountId)
    ? amountForm.accountId
    : ''
  const isNew = accounts.length === 0 || selectedAccountId === NEW_ACCOUNT
  const editingAccount = accounts.find(account => account.id === editingId) || null

  const setAmountField = (patch) => {
    setAmountError('')
    setAmountForm(current => ({ ...current, ...patch }))
  }

  const resetAmountForm = () => {
    setAmountForm(emptyAmount)
    setAmountError('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleImageChange = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      const imageDataUrl = await resizeImage(file)
      setAmountField({ imageDataUrl })
    } catch {
      event.target.value = ''
      setAmountError('Could not use that photo. Try a different image.')
    }
  }

  const handleAddAmount = async (event) => {
    event.preventDefault()
    const value = Math.round(parseFloat(amountForm.amount) * 100) / 100
    if (amountForm.amount.trim() === '' || Number.isNaN(value)) {
      setAmountError('Enter an amount.')
      return
    }
    if (value <= 0) {
      setAmountError('Enter an amount greater than zero.')
      return
    }
    if (value > 9999999999.99) {
      setAmountError('Enter a smaller amount.')
      return
    }
    if (!isNew && !selectedAccountId) {
      setAmountError('Choose an account, or pick New account.')
      return
    }
    if (isNew && !amountForm.name.trim()) {
      setAmountError('Enter a name for the new account.')
      return
    }

    setSavingAmount(true)
    try {
      const saved = await onAddAmount(isNew
        ? {
            name: amountForm.name,
            description: amountForm.description,
            imageDataUrl: amountForm.imageDataUrl,
            amount: value
          }
        : { accountId: selectedAccountId, amount: value })
      if (saved) resetAmountForm()
    } finally {
      setSavingAmount(false)
    }
  }

  const resetEdit = () => {
    setEditForm(emptyEdit)
    setEditingId(null)
  }

  const startEdit = (account) => {
    setEditingId(account.id)
    setEditForm({
      name: account.name,
      description: account.description || '',
      amount: String(account.amount),
      imageDataUrl: account.imageDataUrl || ''
    })
  }

  const handleEditImage = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      const imageDataUrl = await resizeImage(file)
      setEditForm(current => ({ ...current, imageDataUrl }))
    } catch {
      event.target.value = ''
    }
  }

  const handleEdit = async (event) => {
    event.preventDefault()
    const value = parseFloat(editForm.amount)
    if (!editForm.name.trim() || editForm.amount === '' || Number.isNaN(value)) return

    setSavingEdit(true)
    try {
      const saved = await onSaveAccount({
        id: editingId,
        name: editForm.name.trim(),
        description: editForm.description.trim(),
        imageDataUrl: editForm.imageDataUrl,
        amount: value
      })
      if (saved) resetEdit()
    } finally {
      setSavingEdit(false)
    }
  }

  return (
    <div className="budget-view">
      <h2>Accounts</h2>
      <p className="subtitle">
        Add an amount, then choose an existing account or start a new one. The name and description are the purpose.
      </p>

      <div className="budget-total">
        <span className="budget-total-label">Total in accounts</span>
        <span className={`budget-total-value ${totalBalance < 0 ? 'is-negative' : ''}`}>
          {formatPeso(totalBalance)}
        </span>
      </div>

      <h3 className="budget-section-title">{editingAccount ? 'Update account' : 'Add amount'}</h3>

      {editingAccount ? (
        <form className="account-form" onSubmit={handleEdit}>
          <label className="account-image-picker">
            {editForm.imageDataUrl ? (
              <img src={editForm.imageDataUrl} alt="" className="account-image-preview" />
            ) : (
              <span>Add photo</span>
            )}
            <input type="file" accept="image/*" onChange={handleEditImage} />
          </label>

          <div className="account-form-fields">
            <input
              type="text"
              value={editForm.name}
              onChange={(event) => setEditForm(current => ({ ...current, name: event.target.value }))}
              placeholder="Account name (e.g. GCash, Bank)"
            />
            <textarea
              value={editForm.description}
              onChange={(event) => setEditForm(current => ({ ...current, description: event.target.value }))}
              placeholder="Purpose or description"
              rows={2}
            />
            <input
              type="number"
              step="0.01"
              value={editForm.amount}
              onChange={(event) => setEditForm(current => ({ ...current, amount: event.target.value }))}
              placeholder="Balance"
              aria-label="Account balance"
            />
            <p className="amount-form-hint">
              Saving a new balance here updates the account only. It is not added to history.
            </p>
            <div className="account-form-actions">
              <button type="submit" disabled={savingEdit}>{savingEdit ? 'Saving...' : 'Update account'}</button>
              <button type="button" className="account-cancel-btn" onClick={resetEdit}>
                Cancel
              </button>
            </div>
          </div>
        </form>
      ) : (
        <form className="amount-form" onSubmit={handleAddAmount}>
          {isNew && (
            <label className="account-image-picker">
              {amountForm.imageDataUrl ? (
                <img src={amountForm.imageDataUrl} alt="" className="account-image-preview" />
              ) : (
                <span>Add photo</span>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
              />
            </label>
          )}

          <div className="amount-form-fields">
            <input
              type="number"
              step="0.01"
              min="0.01"
              inputMode="decimal"
              value={amountForm.amount}
              onChange={(event) => setAmountField({ amount: event.target.value })}
              placeholder="Amount"
              aria-label="Amount"
            />

            {accounts.length > 0 && (
              <label className="amount-for">
                <span>What is this for?</span>
                <select
                  value={selectedAccountId}
                  onChange={(event) => setAmountField({ accountId: event.target.value })}
                >
                  <option value="">Choose an account</option>
                  {accountsByPurpose.map(account => (
                    <option key={account.id} value={account.id}>
                      {accountPurpose(account.name, account.description)}
                    </option>
                  ))}
                  <option value={NEW_ACCOUNT}>New account</option>
                </select>
              </label>
            )}

            {isNew && (
              <>
                <input
                  type="text"
                  value={amountForm.name}
                  onChange={(event) => setAmountField({ name: event.target.value })}
                  placeholder="Account name (e.g. GCash, Bank)"
                  aria-label="Account name"
                />
                <textarea
                  value={amountForm.description}
                  onChange={(event) => setAmountField({ description: event.target.value })}
                  placeholder="Purpose or description"
                  rows={2}
                  aria-label="Purpose or description"
                />
              </>
            )}

            {amountError && <p className="amount-form-error">{amountError}</p>}

            <div className="account-form-actions">
              <button type="submit" disabled={savingAmount}>
                {savingAmount ? 'Adding...' : 'Add amount'}
              </button>
            </div>
          </div>
        </form>
      )}

      <section className="budget-history-section">
        <h3 className="budget-section-title">History</h3>
        {entries.length === 0 ? (
          <p className="budget-empty">Amounts you add show up here. Changing an account from Edit does not.</p>
        ) : (
          <ul className="budget-history">
            {entries.map(entry => {
              const stillThere = accounts.some(account => account.id === entry.accountId)
              return (
                <li key={entry.id}>
                  <div className="budget-history-main">
                    <span className="budget-history-purpose">
                      {accountPurpose(entry.accountName, entry.accountDescription)}
                    </span>
                    <span className="budget-history-date">{formatWhen(entry.createdAt)}</span>
                    {!stillThere && <span className="budget-history-note">Account removed</span>}
                  </div>
                  <span className="budget-history-amount">+{formatPeso(entry.amount)}</span>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {accounts.length === 0 ? (
        <p className="budget-empty">No accounts yet. Add an amount and it will start a new account.</p>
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
                  {formatPeso(account.amount)}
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
