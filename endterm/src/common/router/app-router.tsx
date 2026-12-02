import { lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Layout } from '@/common/components/layout'
import { AuthGuard } from './guards/auth-guard'
import HomeView from '@/features/home/home-view'

const Catalog = lazy(() => import('@/features/catalog/catalog-view'))
const Print = lazy(() => import('@/features/catalog/print-view'))
const About = lazy(() => import('@/features/about/about-view'))
const Login = lazy(() => import('@/features/auth/login/login-view'))
const Signup = lazy(() => import('@/features/auth/signup/signup-view'))
const Walls = lazy(() => import('@/features/walls/walls-view'))
const Dashboard = lazy(() => import('@/features/dashboard/dashboard-view'))
const Profile = lazy(() => import('@/features/profile/profile-view'))
const NotFound = lazy(() => import('@/features/not-found/not-found-view'))

export function AppRouter() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomeView />} />
        <Route path="prints" element={<Catalog />} />
        <Route path="prints/:id" element={<Print />} />
        <Route path="about" element={<About />} />
        <Route path="login" element={<Login />} />
        <Route path="signup" element={<Signup />} />
        <Route element={<AuthGuard />}>
          <Route path="walls" element={<Walls />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
