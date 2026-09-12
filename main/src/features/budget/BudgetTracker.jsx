import React from 'react';
export default function BudgetTracker({
  transactions = [],
  currentDate,
  itemLabel,
  setItemLabel,
  itemAmount,
  setItemAmount,
  itemType,
  setItemType,
  editingId,
  handleAddOrUpdateTransaction,
  handlePrevMonth,
  handleNextMonth,
  startEditTransaction,
  cancelEdit,
  duplicateTransaction,
  deleteTransaction,
  totalIncome,
  totalExpenses,
  totalSavings,
  remainingBalance
}) {
  //To track which cutoff is selected in the input form
  const [cutoff, setCutoff] = React.useState('15th'); 

  // Format date display (e.g., "September 2025")
  const formattedMonth = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  const handleSubmit = (e) => {
    e.preventDefault();
    handleAddOrUpdateTransaction(e, cutoff);
  };

  // Function to handle to sum up income, expenses, and savings for any subset of items
  const getTotals = (items) => {
    const income = items.filter(item => item.type === 'Income').reduce((acc, t) => acc + t.amount, 0);
    const expenses = items.filter(item => item.type === 'Expense').reduce((acc, t) => acc + t.amount, 0);
    const savings = items.filter(item => item.type === 'Savings').reduce((acc, t) => acc + t.amount, 0);
    return { income, expenses, savings, remaining: income - expenses - savings };
  };

  // Filter transactions into two halves based on the selected cutoff
  const cutOff15items = transactions.filter(t => t.cutoff === '15th' || !t.cutoff);
  const cutOff30items = transactions.filter(t => t.cutoff === '30th');

  // Compute totals for both halves
  const totals15 = getTotals(cutOff15items);
  const totals30 = getTotals(cutOff30items);

  
  
  return (
    <div>
      <h2>Budget Tracker 💸</h2>

      {/* --- MONTH NAVIGATION BAR */}
      <div style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        boxSizing: 'border-box',
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        padding: '12px 20px',
        margin: '15px 0 20px 0',
        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.03)'
      }}>

      {/* Left Arrow */}
      
        <button
          onClick={handlePrevMonth}
          style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #cbd5e1',
            borderRadius: '8px',
            width: '32px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            fontSize: '0.9rem',
            fontWeight: 'bold',
            color: '#334155'
          }}
        >
          &lt;
        </button>
      
      {/* Centered Month Title */}
      <span style={{
        position: 'absolute',
        left: '50%',
        transform: 'translateX(-50%)',
        fontSize: '1.25rem',
        fontWeight: '700',
        color: '#0f172a',
        pointerEvents: 'none' 
      }}>
        {formattedMonth}
      </span>
          
    {/* Right Section: Today Jump Button & Monthly Status */}
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      <span style={{
        fontSize: '0.85rem',
        backgroundColor: '#f1f5f9',
        color: '#475569',
        padding: '6px 12px',
        borderRadius: '20px',
        fontWeight: '500'
      }}>
        {transactions.length} {transactions.length === 1 ? 'entry' : 'entries'}
      </span>

    <button 
      onClick={handleNextMonth}
      style={{
        backgroundColor: '#f8fafc',
        border: '1px solid #cbd5e1',
        borderRadius: '8px',
        width: '32px',
        height: '32px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        fontSize: '0.9rem',
        fontWeight: 'bold',
        color: '#334155'
      }}
    >
      &gt;
    </button>
  </div>

    
    </div>

    {/* --- SIDE-BY-SIDE CUT-OFF CARDS --- */}
    <div style={{display: 'flex', gap: '20px', margin: '20px 0', flexWrap: 'wrap'}}>
      {/* 15th Cut-Off Card */}
      <div style={{flex: '1', minWidth: '280px', padding: '20px', borderRadius: '16px',
        backgroundColor: '#ffffff', border: '1px solid #e2e8f0', 
        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.05)'}}> 
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#1e293b'}}>15th Cut-Off</h3>
          <span style= {{ fontSize: '0.85rem', color: '#64748b'}}>1st - 15th</span> 
        </div>

        <div style={{ margin: '15px 0' }}>
          <span style={{ fontSize: '2rem', fontWeight: 'bold', color: totals15.remaining >= 0 ? '#2d6a4f' : '#c9184a' }}>
            ₱{totals15.remaining.toLocaleString()}
          </span>
          <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#94a3b8'}}>Remaining Balance</p>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid #f1f5f9', margin: '15px 0' }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem'}}>
          <div>
            <span style= {{ fontSize: '0.75rem', color: '#64748b', display: 'block' }}>Income</span>
            <strong style={{ color: '#0077b6', }}>₱{totals15.income.toLocaleString()}</strong>
          </div>
          <div>
            <span style= {{ fontSize: '0.75rem', color: '#64748b', display: 'block'}}>Expenses</span>
            <strong style= {{ color: '#c9184a' }}>₱{totals15.expenses.toLocaleString()}</strong>
          </div>
          <div>
            <span style= {{ fontSize: '0.75rem', color: '#64748b', display: 'block'}}>Savings</span>
            <strong style= {{ color: '#0077b6' }}>₱{totals15.savings.toLocaleString()}</strong>
          </div>
        </div>
      </div>

    {/* 30th Cut-Off Card */}
      <div style= {{ flex: 1, minWidth: '280px', padding: '20px', borderRadius: '16px', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0, 0, 0, 0.05)'}}>
        <div style= {{ display: 'flex', justifyContent: 'space-between' , alignItems: 'center' }}>
          <h3 style= {{ margin: 0, fontSize: '1.2rem', color: '#1e293b'}}>30th Cut-Off</h3>
            <span style= {{ fontSize: '0.85rem', color: '#64748b'}}>16th - End</span>
        </div>
          <div style= {{ margin: '15px 0' }}>
            <span style= {{ fontSize: '2rem', fontWeight: 'bold', color: totals30.remaining >= 0 ? '#2d6a4f' : '#c9184a' }}>
              ₱{totals30.remaining.toLocaleString()}
            </span>
            <p style= {{ margin: '4px 0 0', fontSize: '0.8rem', color: '#94a3b8'}}>Remaining Balance</p>
          </div>

          <hr style= {{ border: 'none', borderTop: '1px solid #f1f5f9', margin: '15px 0' }} />

          <div style= {{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem'}}>
            <div>
              <span style= {{ fontSize: '0.75rem', color: '#64748b', display: 'block' }}>Income</span>
              <strong style= {{ color: '#2d6a4f' }}>₱{totals30.income.toLocaleString()}</strong>
            </div>
            <div style= {{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span style= {{ fontSize: '0.75rem', color: '#64748b', display: 'block'}}>Expenses</span>
              <strong style= {{ color: '#c9184a' }}>₱{totals30.expenses.toLocaleString()}</strong>
            </div>
            <div>
              <span style= {{ fontSize: '0.75rem', color: '#64748b', display: 'block'}}>Savings</span>
              <strong style= {{ color: '#2d6a4f' }}>₱{totals30.savings.toLocaleString()}</strong>
            </div>
          </div>
      </div>
    </div> 

    {/* --- MONTH TOTAL SUMMARY BAR --- */}
    <div style={{ backgroundColor: '#fffbeb', border: '1px solid #fef3c7', borderRadius: '16px', padding: '16px 20px', margin: '0 0 25px 0' }}>
          <h4 style={{ margin: '0 0 10px 0', fontSize: '0.75rem', color: '#b45309', textTransform: 'uppercase', letterSpacing: '0.05rem' }}>
            MONTH TOTAL
          </h4>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <span style={{ fontSize: '0.75rem', color: '#78350f', display: 'block' }}>Income</span>
              <strong style={{ color: '#2d6a4f', fontSize: '1.1rem' }}>₱{totalIncome.toLocaleString()}</strong>
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', color: '#78350f', display: 'block' }}>Expenses</span>
              <strong style={{ color: '#c9184a', fontSize: '1.1rem'}}>₱{totalExpenses.toLocaleString()}</strong>
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', color: '#78350f', display: 'block' }}>Savings</span>
              <strong style={{ color: '#0077b6', fontSize: '1.1rem' }}>₱{totalSavings.toLocaleString()}</strong>
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', color: '#78350f', display: 'block' }}>Remaining Balance</span>
              <strong style={{ color: '#0077b6', fontSize: '1.1rem' }}>₱{remainingBalance.toLocaleString()}</strong>
            </div>
          </div>
        </div>
      {/* --- INPUT FORM --- */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '25px'}}>
          <input
            type="text"
            value={itemLabel}
            onChange={(e) => setItemLabel(e.target.value)}
            placeholder="Label (e.g. Salary, SPAY, Switch 2)"
            style={{flex: 2, padding: '10px', borderRadius: '10px', border: '1px solid #ccc' }}
          />
          <input
            type="number"
            value={itemAmount}
            onChange={(e) => setItemAmount(e.target.value)}
            style={{ flex: 1, padding: '10px', borderRadius: '10px', border: '1px solid #ccc'}}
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

        {/* Cutoff Dropdown */}
          <select
            value={cutoff}
            onChange={(e) => setCutoff(e.target.value)}
            style={{ padding: '10px', borderRadius: '12px', border: '2px solid #e7c6ff', outline: 'none', backgroundColor: '#f8fafc' }}
          >
            <option value="15th">15th Cut-off</option>
            <option value="30th">30th Cut-off</option>
          </select>

          <button type="submit" style={{ padding: '10px 16px', borderRadius: '10px', cursor: 'pointer' }}>
            {editingId ? 'Update Entry' : 'Add Entry'}
          </button>
          {editingId && (
            <button type="button" onClick={cancelEdit} style={{ padding: '10px 16px', borderRadius: '10px', backgroundColor: '#aaa', color: '#fff'}}>
              Cancel
            </button>
          )}
        </form>

      {/* --- TRANSACTIONS COLUMNS --- */}
        <div style={{ display: 'flex', gap: '15px', marginTop: '25px', flexWrap: 'wrap'}}>
         {['Income', 'Expense', 'Savings'].map(type => (
          <div key={type} style={{ flex: 1, minWidth: '220px', background: '#fafafc', padding: '15px', borderRadius: '12px', border: '1px solid #eee' }}>
            <h3>{type}</h3>
            <ul style={{ marginTop: '10px', listStyle: 'none', padding: 0}}>
              {transactions
                .filter(t => t.type == type)
                .map(item => (
                  <li key={item.id} style={{ backgroundColor: '#fff', marginBottom: '8px', borderRadius: '8px', padding: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid #f1f5f9' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px'}}>
                        <strong>{item.label}</strong>
                        <span style={{ fontSize: '0.7rem', padding: '2px 6px', borderRadius: '4px', backgroundColor: '#e2e8f0', color: '#475569' }}>
                          {item.cutoff || '15th'}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.9rem', color: '#666', margin: '2px 0 0' }}>₱{Number(item.amount).toLocaleString()}</p>
                    </div>
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <button style={{ fontSize: '0.8rem', padding: '4px 8px' }} onClick={() =>  duplicateTransaction(item)}>📋</button>
                      <button style={{ fontSize: '0.8rem', padding: '4px 8px' }} onClick={() => {
                        startEditTransaction(item);
                        if (item.cutoff) setCutoff(item.cutoff);
                      }}>✏️</button>
                      <button style={{ fontSize: '0.8rem', padding: '4px 8px' }} onClick={() => deleteTransaction(item.id)}>🗑️</button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
  );
}