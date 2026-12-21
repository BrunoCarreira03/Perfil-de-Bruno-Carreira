import { useEffect, useState } from 'react'
import { Menu, Moon, Sun, X } from 'lucide-react'
import { Button } from './shadcn/button'

const Header = ({ profile }) => {
  const name = profile?.name || 'Bruno Sebastião Carreira'
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'BC'
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  // A classe inicial vem do script em index.html (sem flash de tema errado).
  const [isDark, setIsDark] = useState(
    () => document.documentElement.classList.contains('dark'),
  )

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsMenuOpen(false)
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light'
  }, [isDark])

  const toggleTheme = () => {
    setIsDark((dark) => {
      const next = !dark
      try {
        localStorage.setItem('perfil-tema', next ? 'escuro' : 'claro')
      } catch {
        // Sem armazenamento disponível, o tema vale só para esta visita.
      }
      return next
    })
  }

  const closeMenu = () => setIsMenuOpen(false)

  return (
    <header className="site-header">
      <div className="site-container header-container">
        <a className="site-brand" href="#about" onClick={closeMenu}>
          <span className="site-brand-mark" aria-hidden="true">{initials}</span>
          <span className="site-brand-name">{name}</span>
        </a>
        <Button
          className="theme-toggle"
          aria-label={isDark ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
          aria-pressed={isDark}
          onClick={toggleTheme}
          type="button"
          size="icon"
          variant="outline"
        >
          {isDark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
        </Button>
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
