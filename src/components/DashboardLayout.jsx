import * as React from 'react'
import { useSessionStorage } from '@/hooks/useAdminLocalStorage'
import { 
  Menu,
  X,
  Sun,
  Moon,
  Settings,
  LogOut,
} from 'lucide-react'

import { 
  Card, 
  Tabs, 
  TabsList, 
  TabsTrigger,
  Tab,
  Tooltip,
  Badge,
} from '@/components/ui'

/**
 * DashboardLayout component
 * Main layout with sidebar, dark mode toggle, and content area
 */
const DashboardLayout = ({ 
  children, 
  title, 
  showSidebar = true 
}) => {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false)
  const [isDark, setIsDark] = useSessionStorage('dark-mode', null)

  // Initialize dark mode
  React.useEffect(() => {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    if (isDark === null) {
      setIsDark(prefersDark)
    }
  }, [isDark])

  // Apply dark mode class
  React.useEffect(() => {
    if (isDark === null) return
    const html = document.documentElement
    if (isDark) {
      html.classList.add('dark')
    } else {
      html.classList.remove('dark')
    }
  }, [isDark])

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top Bar */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-border bg-background/80 backdrop-blur-sm">
        <div className="flex items-center gap-4">
          {showSidebar && (
            <button
              onClick={() => setIsMenuOpen(true)}
              aria-label="Abrir menu"
              className="p-2 rounded-md hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <h1 className="text-2xl font-bold">{title}</h1>
        </div>
        
        {/* Dark Mode Toggle */}
        <DarkModeToggle />
      </header>

      {/* Sidebar */}
      {showSidebar && <Sidebar />}

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-6 @media(max-width: 768px) { p-4 }">
        {children}
      </main>

      {/* Mobile Menu Overlay */}
      {isMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm flex items-center justify-center"
          onClick={() => setIsMenuOpen(false)}
        />
      )}
    </div>
  )
}

export default DashboardLayout