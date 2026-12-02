import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthSession } from '@/features/auth/hooks/use-auth-session'

export function AuthGuard() {
  const { user, loading } = useAuthSession()
  const location = useLocation()
  if (loading)
    return (
      <p className="container feedback" role="status">
        Opening your studio…
      </p>
    )
  return user ? (
    <Outlet />
  ) : (
    <Navigate replace to="/login" state={{ from: location.pathname + location.search }} />
  )
}
