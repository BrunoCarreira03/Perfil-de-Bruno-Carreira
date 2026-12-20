import * as React from 'react'
import { 
  Menu, 
  X, 
  Folder, 
  File, 
  FolderPlus, 
  Settings, 
  LogOut,
  Sun,
  Moon
} from 'lucide-react'

/**
 * Sidebar component for the admin panel
 * Features:
 * - Responsive design (collapsible on mobile)
 * - Active page highlighting
 * - Dark mode awareness
 * - Navigation with icons
 */
const Sidebar = () => {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false)
  const [isCollapsed, setIsCollapsed] = React.useState(false)

  // Check if running in admin context
  const isAdmin = typeof window !== 'undefined' && 
    (window.location.pathname.includes('/admin') || window.location.pathname === '/')

  const navigationItems = [
    { 
      key: 'dashboard', 
      label: 'Dashboard', 
      icon: Menu,
      href: '/admin'
    },
    { 
      key: 'projects', 
      label: 'Projetos', 
      icon: Folder,
      href: '/admin/projects'
    },
    { 
      key: 'notes', 
      label: 'Notas', 
      icon: File,
      href: '/admin/notes'
    },
    { 
      key: 'contact-management', 
      label: 'Gestão de Contato', 
      icon: Settings,
      href: '/admin/contact'
    },
  ]

  const handleToggle = () => setIsMenuOpen(!isMenuOpen)
  const handleClose = () => setIsMenuOpen(false)

  return (
    <nav 
      className="fixed left-0 top-0 h-full w-64 bg-background border-r border-border transition-transform duration-300 
        transform ${
          isCollapsed ? 'translate-x-full' : 'translate-x-0'
        } md:translate-x-0 z-50"
      aria-label="Painel de navegação principal"
    >
      <div className="flex items-center justify-between h-16 px-4 border-b border-border">
        <h2 className="text-xl font-bold">
          {isCollapsed ? <span className="hidden" /> : 'Admin Panel'}
        </h2>
        <button
          onClick={handleToggle}
          aria-label="Abrir menu"
          aria-expanded={isMenuOpen}
          className="p-2 rounded-md hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <ul 
        role="navigation"
        aria-label="Itens de navegação"
        className="space-y-1 px-2 pt-2 max-h-96 overflow-y-auto"
      >
        {navigationItems.map((item) => (
          <li 
            key={item.key}
            className="group rounded-md px-3 py-2 text-sm font-medium 
              ${
                isCollapsed
                  ? 'flex items-center justify-center'
                  : 'flex items-center gap-3'
            } hover:bg-primary/10 focus-visible:bg-primary/20'
          >
            <a 
              href={item.href}
              onClick={isMenuOpen ? handleClose : undefined}
              className="w-full rounded-md px-3 py-2 text-left 
                ${
                  isCollapsed
                    ? ''
                    : 'hover:bg-primary/10 focus-visible:bg-primary/20'
                }'
            >
              {isCollapsed ? (
                <item.icon 
                  className="h-5 w-5"
                />
              ) : (
                <>
                  <item.icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </>
              )}
            </a>
          </li>
        ))}
      </ul>

      {/* Collapse toggle for mobile */}
      {isAdmin && (
        <div className="p-4 border-t border-border mt-auto">
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            aria-label="Colapsar/expandir barra lateral"
            className="w-full rounded-md py-2 text-sm font-medium 
              hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {isCollapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'}
          </button>
        </div>
      )}
    </nav>
  )
}

export default Sidebar