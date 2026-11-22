import { useEffect, useState } from 'react'
import PasswordInput from '../../components/auth/PasswordInput'
import { digitsOnly, friendlyPinError, hashPin, isValidPin, loadPinHash, savePinHash } from './pin'

function PinField({ label, value, onChange, autoFocus }) {
  return (
    <label className="pin-field">
      <span>{label}</span>
      <PasswordInput
        value={value}
        onChange={(event) => onChange(digitsOnly(event.target.value))}
        inputMode="numeric"
        autoComplete="off"
        maxLength={4}
        aria-label={label}
        autoFocus={autoFocus}
      />
    </label>
  )
}

export default function PinLock({ userId, title, intro, onUnlock, onCancel }) {
  const [phase, setPhase] = useState('loading')
  const [storedHash, setStoredHash] = useState(null)
  const [pin, setPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [currentPin, setCurrentPin] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const resetFields = () => {
    setPin('')
    setConfirmPin('')
    setCurrentPin('')
  }

  const load = async () => {
    setPhase('loading')
    setError('')
    try {
      const hash = await loadPinHash()
      setStoredHash(hash)
      setPhase(hash ? 'enter' : 'set')
    } catch (loadError) {
      setError(friendlyPinError(loadError, 'load'))
      setPhase('unavailable')
    }
  }

  useEffect(() => {
    let cancelled = false

    const run = async () => {
      try {
        const hash = await loadPinHash()
        if (cancelled) return
        setStoredHash(hash)
        setPhase(hash ? 'enter' : 'set')
      } catch (loadError) {
        if (cancelled) return
        setError(friendlyPinError(loadError, 'load'))
        setPhase('unavailable')
      }
    }

    run()
    return () => {
      cancelled = true
    }
  }, [userId])

  const handleSet = async (event) => {
    event.preventDefault()
    if (!isValidPin(pin) || !isValidPin(confirmPin)) {
      setError('Use 4 digits.')
      return
    }
    if (pin !== confirmPin) {
      setError('Those PINs do not match.')
      return
    }

    setBusy(true)
    setError('')
    try {
      await savePinHash(userId, pin)
      onUnlock()
    } catch (saveError) {
      setError(friendlyPinError(saveError, 'save'))
    } finally {
      setBusy(false)
    }
  }

  const handleEnter = async (event) => {
    event.preventDefault()
    if (!isValidPin(pin)) {
      setError('Use 4 digits.')
      return
    }

    setBusy(true)
    setError('')
    setNotice('')
    try {
      const hash = await hashPin(pin, userId)
      if (hash !== storedHash) {
        setError('That PIN is not right.')
        setPin('')
        return
      }
      onUnlock()
    } catch (checkError) {
      setError(friendlyPinError(checkError, 'load'))
    } finally {
      setBusy(false)
    }
  }

  const handleChange = async (event) => {
    event.preventDefault()
    if (!isValidPin(currentPin) || !isValidPin(pin) || !isValidPin(confirmPin)) {
      setError('Use 4 digits.')
      return
    }
    if (pin !== confirmPin) {
      setError('Those PINs do not match.')
      return
    }

    setBusy(true)
    setError('')
    try {
      const currentHash = await hashPin(currentPin, userId)
      if (currentHash !== storedHash) {
        setError('That PIN is not right.')
        setCurrentPin('')
        return
      }
      const nextHash = await savePinHash(userId, pin)
      setStoredHash(nextHash)
      resetFields()
      setNotice('PIN updated. Enter it to continue.')
      setPhase('enter')
    } catch (saveError) {
      setError(friendlyPinError(saveError, 'save'))
    } finally {
      setBusy(false)
    }
  }

  const startChange = () => {
    resetFields()
    setError('')
    setNotice('')
    setPhase('change')
  }

  const cancelChange = () => {
    resetFields()
    setError('')
    setNotice('')
    setPhase('enter')
  }

  let heading = title
  let message = intro
  if (phase === 'set') {
    heading = 'Choose a PIN'
    message = 'Pick 4 digits. You will enter them each time you open Budget, Expenses, or the money totals.'
  } else if (phase === 'change') {
    heading = 'Change PIN'
    message = 'Enter your current PIN, then choose a new 4-digit PIN.'
  }

  return (
    <section className="pin-lock">
      <h2>{heading}</h2>
      {phase !== 'loading' && phase !== 'unavailable' && (
        <p className="subtitle">{message}</p>
      )}

      {phase === 'loading' && <p className="subtitle">Checking your PIN...</p>}

      {phase === 'unavailable' && (
        <>
          {error && <p className="pin-lock-error">{error}</p>}
          <button type="button" onClick={load}>Try again</button>
        </>
      )}

      {phase === 'set' && (
        <form className="pin-lock-form" onSubmit={handleSet}>
          <PinField label="PIN" value={pin} onChange={setPin} autoFocus />
          <PinField label="Confirm PIN" value={confirmPin} onChange={setConfirmPin} />
          {error && <p className="pin-lock-error">{error}</p>}
          <div className="pin-lock-actions">
            <button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save PIN'}</button>
            {onCancel && (
              <button type="button" className="account-cancel-btn" onClick={onCancel}>
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      {phase === 'enter' && (
        <form className="pin-lock-form" onSubmit={handleEnter}>
          <PinField label="PIN" value={pin} onChange={setPin} autoFocus />
          {notice && <p className="pin-lock-notice">{notice}</p>}
          {error && <p className="pin-lock-error">{error}</p>}
          <div className="pin-lock-actions">
            <button type="submit" disabled={busy}>{busy ? 'Checking...' : 'Unlock'}</button>
            {onCancel && (
              <button type="button" className="account-cancel-btn" onClick={onCancel}>
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      {phase === 'change' && (
        <form className="pin-lock-form" onSubmit={handleChange}>
          <PinField label="Current PIN" value={currentPin} onChange={setCurrentPin} autoFocus />
          <PinField label="New PIN" value={pin} onChange={setPin} />
          <PinField label="Confirm new PIN" value={confirmPin} onChange={setConfirmPin} />
          {error && <p className="pin-lock-error">{error}</p>}
          <div className="pin-lock-actions">
            <button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Update PIN'}</button>
            <button type="button" className="account-cancel-btn" onClick={cancelChange}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {phase === 'enter' && (
        <div className="pin-lock-links">
          <button type="button" className="auth-switch" onClick={startChange}>
            Change PIN
          </button>
        </div>
      )}
    </section>
  )
}
