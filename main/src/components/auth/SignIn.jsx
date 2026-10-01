import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import PasswordInput from './PasswordInput'

const COPY = {
  signin: {
    intro: 'Sign in to see your data on any device.',
    submit: 'Sign in',
    submitting: 'Signing in...'
  },
  signup: {
    intro: 'Create an account to sync your data across devices.',
    submit: 'Create account',
    submitting: 'Creating account...'
  },
  reset: {
    intro: "Enter your email and we'll send you a link to set a new password.",
    submit: 'Send reset link',
    submitting: 'Sending...'
  }
}

export default function SignIn() {
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  const goTo = (nextMode) => {
    setMode(nextMode)
    setStatus('idle')
    setError('')
    setPassword('')
    setConfirmPassword('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const trimmedEmail = email.trim()
    if (!trimmedEmail) return

    if (mode === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setStatus('submitting')
    setError('')

    if (mode === 'reset') {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: window.location.origin
      })

      if (resetError) {
        setError(resetError.message)
        setStatus('idle')
        return
      }

      setStatus('reset-sent')
      return
    }

    if (mode === 'signup') {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: { emailRedirectTo: window.location.origin }
      })

      if (signUpError) {
        setError(signUpError.message)
        setStatus('idle')
        return
      }

      // No session means the project requires email confirmation before first login.
      setStatus(data.session ? 'idle' : 'confirm')
      return
    }

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password
    })

    if (signInError) {
      setError(signInError.message)
      setStatus('idle')
    }
  }

  if (status === 'confirm' || status === 'reset-sent') {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <h2>Sprout Space 🌱</h2>
          <p className="auth-muted">
            {status === 'confirm'
              ? <>Check <strong>{email.trim()}</strong> to confirm your account, then come back and sign in.</>
              : <>Check <strong>{email.trim()}</strong> for a link to set a new password. Open it on this device.</>}
          </p>
          <p className="auth-muted auth-toggle">
            <button type="button" className="auth-switch" onClick={() => goTo('signin')}>
              Back to sign in
            </button>
          </p>
        </div>
      </div>
    )
  }

  const copy = COPY[mode]

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <h2>Sprout Space 🌱</h2>
        <p className="auth-muted">{copy.intro}</p>
        <form className="auth-form" onSubmit={handleSubmit}>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
          {mode !== 'reset' && (
            <PasswordInput
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Password"
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              minLength={6}
              required
            />
          )}
          {mode === 'signup' && (
            <PasswordInput
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Confirm password"
              autoComplete="new-password"
              minLength={6}
              required
            />
          )}
          <button type="submit" disabled={status === 'submitting'}>
            {status === 'submitting' ? copy.submitting : copy.submit}
          </button>
        </form>
        {error && <p className="auth-error">{error}</p>}

        {mode === 'signin' && (
          <>
            <p className="auth-muted auth-toggle">
              <button type="button" className="auth-switch" onClick={() => goTo('reset')}>
                Forgot password?
              </button>
            </p>
            <p className="auth-muted auth-toggle">
              New here?{' '}
              <button type="button" className="auth-switch" onClick={() => goTo('signup')}>
                Create an account
              </button>
            </p>
          </>
        )}
        {mode !== 'signin' && (
          <p className="auth-muted auth-toggle">
            {mode === 'signup' && 'Already have an account? '}
            <button type="button" className="auth-switch" onClick={() => goTo('signin')}>
              {mode === 'signup' ? 'Sign in' : 'Back to sign in'}
            </button>
          </p>
        )}
      </div>
    </div>
  )
}
