import React, { useState } from 'react'

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen)
  }

  const closeMenu = () => {
    setIsMenuOpen(false)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setIsMenuOpen(false)
    }
  }

  React.useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  return (
    <header role="banner">
      <div className="header-container">
        <h1>Bruno Sebastião Carreira</h1>
        <button 
          className={`mobile-menu-toggle ${isMenuOpen ? 'active' : ''}`}
          aria-label="Abrir menu de navegação" 
          aria-expanded={isMenuOpen}
          onClick={toggleMenu}
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
        <nav role="navigation" aria-label="Navegação principal">
          <ul className={`nav-menu ${isMenuOpen ? '' : 'hidden'}`}>
            <li>
              <a 
                href="#about" 
                aria-label="Ir para secção Sobre"
                onClick={closeMenu}
              >
                Sobre
              </a>
            </li>
            <li>
              <a 
                href="#portfolio" 
                aria-label="Ir para secção Portfólio"
                onClick={closeMenu}
              >
                Portfólio
              </a>
            </li>
            <li>
              <a 
                href="#contact" 
                aria-label="Ir para secção Contacto"
                onClick={closeMenu}
              >
                Contacto
              </a>
            </li>
            <li>
              <a 
                href="#notas" 
                aria-label="Ir para secção Bloco de Notas"
                onClick={closeMenu}
              >
                Bloco de Notas
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  )
}

export default Header
