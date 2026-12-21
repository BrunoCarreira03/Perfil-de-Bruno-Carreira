import React, { Suspense, lazy, useEffect, useState } from 'react'
import Header from './components/Header'
import About from './components/About'
import Portfolio from './components/Portfolio'
import Contact from './components/Contact'
import Notes from './components/Notes.jsx'
import Footer from './components/Footer.jsx'
import { useScrollAnimations } from './hooks/useScrollAnimations'
import { firebaseConfigured } from './lib/firebase'
import { defaultProfile } from './lib/profile'
import { useSmoothScrolling } from './hooks/useSmoothScrolling'
const AdminPage = lazy(() => import('./AdminPage.jsx'))

function App() {
  const [isAdmin, setIsAdmin] = useState(isAdminRoute)

  useEffect(() => {
    const updateRoute = () => setIsAdmin(isAdminRoute())
    window.addEventListener('hashchange', updateRoute)
    window.addEventListener('popstate', updateRoute)
    return () => {
      window.removeEventListener('hashchange', updateRoute)
      window.removeEventListener('popstate', updateRoute)
    }
  }, [])

  if (isAdmin) {
    return (
      <Suspense fallback={<p className="admin-loading">A carregar o backoffice...</p>}>
        <AdminPage />
      </Suspense>
    )
  }

  return <PortfolioPage />
}

function isAdminRoute() {
  return window.location.pathname === '/backoffice'
    || window.location.pathname.startsWith('/backoffice/')
    || window.location.pathname === '/admin'
    || window.location.pathname.startsWith('/admin/')
    || window.location.hash === '#/admin'
}

function PortfolioPage() {
  // Inicializar hooks para funcionalidades
  useScrollAnimations()
  useSmoothScrolling()
  const [profile, setProfile] = useState(defaultProfile)

  useEffect(() => {
    if (!firebaseConfigured) return undefined
    let active = true
    let unsubscribe
    import('./lib/publicService.js')
      .then(({ watchProfile }) => {
        if (!active) return
        unsubscribe = watchProfile(
          (nextProfile) => setProfile(nextProfile),
          () => setProfile(defaultProfile),
        )
      })
      .catch(() => setProfile(defaultProfile))
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [])

  return (
    <>
      <a className="skip-link" href="#portfolio">Saltar para os projetos</a>
      <Header profile={profile} />
      <main role="main">
        <About profile={profile} />
        <Portfolio />
        <Contact />
        <Notes />
      </main>
      <Footer profile={profile} />
    </>
  )
}

export default App
