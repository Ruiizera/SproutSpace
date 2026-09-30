import { useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function SignIn() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!email.trim()) return

    setStatus('sending')
    setError('')

    const { error: signInError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin }
    })

    if (signInError) {
      setError(signInError.message)
      setStatus('idle')
      return
    }

    setStatus('sent')
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <h2>Sprout Space 🌱</h2>
        {status === 'sent' ? (
          <p className="auth-muted">
            Check <strong>{email.trim()}</strong> for a sign-in link. Open it on this device to continue.
          </p>
        ) : (
          <>
            <p className="auth-muted">Sign in with your email to see your data on any device.</p>
            <form className="auth-form" onSubmit={handleSubmit}>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
              />
              <button type="submit" disabled={status === 'sending'}>
                {status === 'sending' ? 'Sending...' : 'Send sign-in link'}
              </button>
            </form>
            {error && <p className="auth-error">{error}</p>}
          </>
        )}
      </div>
    </div>
  )
}
