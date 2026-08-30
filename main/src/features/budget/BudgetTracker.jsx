export default function BudgetTracker({
  transactions,
  itemLabel,
  setItemLabel,
  itemAmount,
  setItemAmount,
  itemType,
  setItemType,
  editingId,
  handleAddOrUpdateTransaction,
  startEditTransaction,
  cancelEdit,
  duplicateTransaction,
  deleteTransaction,
  totalIncome,
  totalExpenses,
  totalSavings,
  remainingBalance
}) {
  return (
    <div>
      <h2>Budget Tracker 💸</h2>

      {/* Summary Cards */}
      <div style={{ display: 'flex', gap: '15px', margin: '20px 0', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, padding: '15px', borderRadius: '12px', backgroundColor: '#d8f3dc' }}>
          <h4>Income ↗️</h4>
          <p style={{ fontSize: '1.4rem', fontWeight: 'bold', color: '#2d6a4f' }}>
            ₱{totalIncome.toLocaleString()}
          </p>
        </div>
        <div style={{ flex: 1, padding: '15px', borderRadius: '12px', backgroundColor: '#ffccd5' }}>
          <h4>Expenses ↘️</h4>
          <p style={{ fontSize: '1.4rem', fontWeight: 'bold', color: '#c9184a' }}>
            ₱{totalExpenses.toLocaleString()}
          </p>
        </div>
        <div style={{ flex: 1, padding: '15px', borderRadius: '12px', backgroundColor: '#c0fdff' }}>
          <h4>Savings 🐷</h4>
          <p style={{ fontSize: '1.4rem', fontWeight: 'bold', color: '#0077b6' }}>
            ₱{totalSavings.toLocaleString()}
          </p>
        </div>
        <div style={{ flex: 1, padding: '15px', borderRadius: '12px', backgroundColor: '#2d6a4f', color: '#fff' }}>
          <h4>Remaining 💰</h4>
          <p style={{ fontSize: '1.4rem', fontWeight: 'bold' }}>
            ₱{remainingBalance.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Input Form */}
      <form onSubmit={handleAddOrUpdateTransaction} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <input
          type="text"
          value={itemLabel}
          onChange={(e) => setItemLabel(e.target.value)}
          placeholder="Label (e.g. Salary, SPAY, Switch2)"
          style={{ flex: 2 }}
        />
        <input
          type="number"
          value={itemAmount}
          onChange={(e) => setItemAmount(e.target.value)}
          placeholder="Amount (₱)"
          style={{ flex: 1 }}
        />
        <select
          value={itemType}
          onChange={(e) => setItemType(e.target.value)}
          style={{ padding: '10px', borderRadius: '12px', border: '2px solid #e7c6ff', outline: 'none' }}
        >
          <option value="Income">Income</option>
          <option value="Expense">Expense</option>
          <option value="Savings">Savings</option>
        </select>
        <button type="submit">
          {editingId ? 'Update Entry' : 'Add Entry'}
        </button>
        {editingId && (
          <button type="button" onClick={cancelEdit} style={{ backgroundColor: '#aaa' }}>
            Cancel
          </button>
        )}
      </form>

      {/* Transactions Columns */}
      <div style={{ display: 'flex', gap: '15px', marginTop: '25px', flexWrap: 'wrap' }}>
        {['Income', 'Expense', 'Savings'].map(type => (
          <div key={type} style={{ flex: 1, minWidth: '220px', background: '#fafafc', padding: '15px', borderRadius: '12px', border: '1px solid #eee' }}>
            <h3>{type}</h3>
            <ul style={{ marginTop: '10px' }}>
              {transactions
                .filter(t => t.type === type)
                .map(item => (
                  <li key={item.id} style={{ backgroundColor: '#fff', marginBottom: '8px', borderRadius: '8px', padding: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong>{item.label}</strong>
                      <p style={{ fontSize: '0.9rem', color: '#666' }}>₱{item.amount.toLocaleString()}</p>
                    </div>
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <button style={{ fontSize: '0.8rem', padding: '4px 8px' }} onClick={() => duplicateTransaction(item)}>📋</button>
                      <button style={{ fontSize: '0.8rem', padding: '4px 8px' }} onClick={() => startEditTransaction(item)}>✏️</button>
                      <button style={{ fontSize: '0.8rem', padding: '4px 8px' }} onClick={() => deleteTransaction(item.id)}>🗑️</button>
                    </div>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}