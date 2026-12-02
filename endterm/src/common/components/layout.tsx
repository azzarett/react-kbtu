import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { ArrowUpRight, CircleUserRound, Menu, X } from 'lucide-react'
import { useAuthSession } from '@/features/auth/hooks/use-auth-session'
import styles from './layout.module.css'

function Brand() {
  return (
    <Link to="/" className={styles.brand} aria-label="Printroom home">
      <span className={styles.mark} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      Printroom
    </Link>
  )
}
const nav = [
  ['/', 'Home'],
  ['/prints', 'Print archive'],
  ['/walls', 'My walls'],
  ['/about', 'About'],
]
export function Layout() {
  const { user } = useAuthSession()
  const { pathname } = useLocation()
  const [menuPath, setMenuPath] = useState<string | null>(null)
  const open = menuPath === pathname
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        Skip to content
      </a>
      <header className={styles.header}>
        <div className={'container ' + styles.bar}>
          <Brand />
          <nav
            onClick={() => setMenuPath(null)}
            aria-label="Main navigation"
            className={open ? styles.openNav : styles.nav}
          >
            {nav.map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) => (isActive ? styles.active : undefined)}
              >
                {label}
              </NavLink>
            ))}
            {user && <NavLink to="/dashboard">Dashboard</NavLink>}
          </nav>
          <div className={styles.tools}>
            <span className={styles.status} title="Network connection">
              <i className={online ? styles.online : styles.offline} />
              {online ? 'Online' : 'Offline'}
            </span>
            <Link className={styles.signin} to={user ? '/profile' : '/login'}>
              {user ? <CircleUserRound size={16} /> : null}
              {user ? 'Profile' : 'Sign in'}
              <ArrowUpRight size={14} />
            </Link>
            <button
              className={styles.menu}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              onClick={() => setMenuPath(open ? null : pathname)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      {!online && (
        <div role="status" className={styles.banner}>
          Offline · Previously opened prints are available.{' '}
          <a href={import.meta.env.BASE_URL + 'offline.html'}>Offline guide</a>
        </div>
      )}
      <main id="main" tabIndex={-1}>
        <Suspense
          fallback={
            <p role="status" className="container feedback">
              Opening the studio…
            </p>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <footer className={styles.footer}>
        <div className="container">
          <Brand />
          <a href="https://www.artic.edu/open-access" target="_blank" rel="noreferrer">
            Art Institute of Chicago · Open access <ArrowUpRight size={13} />
          </a>
        </div>
      </footer>
    </>
  )
}
