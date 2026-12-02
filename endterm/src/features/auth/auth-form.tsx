import { Link } from 'react-router-dom'

import { useAuthFlow } from './hooks/use-auth-flow'
import styles from './auth-form.module.css'

interface AuthFormProps {
  mode: 'login' | 'signup'
}

export function AuthForm({ mode }: AuthFormProps) {
  const { error, pending, submit, from } = useAuthFlow(mode)
  const isLogin = mode === 'login'
  const heading = isLogin ? 'Sign in' : 'Create an account'

  return (
    <section className={styles.section} aria-labelledby="auth-title">
      <div className={styles.introduction}>
        <p className="eyebrow">Your printroom</p>
        <h1 className="page-title" id="auth-title">{heading}</h1>
        <p>{isLogin ? 'Return to your saved walls.' : 'Save walls and plan how to hang your favorite prints.'}</p>
      </div>
      <form className={styles.form} onSubmit={submit} noValidate aria-busy={pending}>
        <label className={styles.field}>
          Email address
          <input type="email" name="email" autoComplete="email" required disabled={pending} />
        </label>
        <label className={styles.field}>
          Password
          <input
            type="password"
            name="password"
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            required
            minLength={isLogin ? undefined : 8}
            aria-describedby={isLogin ? undefined : 'password-rules'}
            disabled={pending}
          />
        </label>
        {!isLogin && (
          <>
            <p id="password-rules" className={styles.hint}>
              Use at least 8 characters, including a number and a special character.
            </p>
            <label className={styles.field}>
              Confirm password
              <input type="password" name="confirmation" autoComplete="new-password" required disabled={pending} />
            </label>
          </>
        )}
        {error && <p className="feedback" role="alert">{error}</p>}
        <button className="button" type="submit" disabled={pending}>
          {pending ? (isLogin ? 'Signing in…' : 'Creating account…') : heading}
        </button>
        <p className={styles.switchAccount}>
          {isLogin ? 'New to Printroom?' : 'Already have an account?'}{' '}
          <Link to={isLogin ? '/signup' : '/login'} state={{ from }}>
            {isLogin ? 'Create an account' : 'Sign in'}
          </Link>
        </p>
      </form>
    </section>
  )
}
