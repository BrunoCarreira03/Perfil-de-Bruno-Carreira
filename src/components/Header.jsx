import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Button } from './shadcn/button'

const Header = ({ profile }) => {
  const name = profile?.name || 'Bruno Sebastião Carreira'
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'BC'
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
          <span className="site-brand-mark" aria-hidden="true">{initials}</span>
          <span className="site-brand-name">{name}</span>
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
