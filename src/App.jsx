import React from 'react'
import Header from './components/Header'
import About from './components/About'
import Portfolio from './components/Portfolio'
import Contact from './components/Contact'
import Notes from './components/Notes'
import { useScrollAnimations } from './hooks/useScrollAnimations'
import { useSmoothScrolling } from './hooks/useSmoothScrolling'

function App() {
  // Inicializar hooks para funcionalidades
  useScrollAnimations()
  useSmoothScrolling()

  return (
    <>
      <Header />
      <main role="main">
        <About />
        <Portfolio />
        <Contact />
        <Notes />
      </main>
    </>
  )
}

export default App
