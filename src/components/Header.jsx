import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Button } from './shadcn/button'

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsMenuOpen(false)
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const closeMenu = () => setIsMenuOpen(false)

  return (
    <header className="site-header">
      <div className="site-container header-container">
        <a className="site-brand" href="#about" onClick={closeMenu}>
          <span className="site-brand-mark" aria-hidden="true">BC</span>
          <span className="site-brand-name">Bruno Sebastião Carreira</span>
        </a>
        <Button
          className="mobile-menu-toggle"
          aria-label={isMenuOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
          aria-expanded={isMenuOpen}
          aria-controls="site-navigation"
          onClick={() => setIsMenuOpen((open) => !open)}
          type="button"
          size="icon"
          variant="outline"
        >
          {isMenuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </Button>
        <nav
          aria-label="Navegação principal"
          className={`site-nav${isMenuOpen ? ' is-open' : ''}`}
          id="site-navigation"
        >
          <Button asChild className="site-nav-link" onClick={closeMenu} size="sm" variant="ghost">
            <a href="#about">Sobre</a>
          </Button>
          <Button asChild className="site-nav-link" onClick={closeMenu} size="sm" variant="ghost">
            <a href="#portfolio">Portfólio</a>
          </Button>
          <Button asChild className="site-nav-link" onClick={closeMenu} size="sm" variant="ghost">
            <a href="#contact">Contacto</a>
          </Button>
          <Button asChild className="site-nav-link" onClick={closeMenu} size="sm" variant="ghost">
            <a href="#notas">Notas</a>
          </Button>
        </nav>
      </div>
    </header>
  )
}

export default Header
