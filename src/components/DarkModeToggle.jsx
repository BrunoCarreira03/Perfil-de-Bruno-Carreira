import * as React from 'react'
import { useSessionStorage } from '@/hooks/useAdminLocalStorage'
import { Moon, Sun } from 'lucide-react'

/**
 * Dark Mode Toggle component
 * Toggles between light and dark mode using system preference and user preference
 * Persists user preference in sessionStorage
 */
const DarkModeToggle = () => {
  const [isDark, setIsDark] = useSessionStorage('dark-mode', null)

  // Check system preference on mount
  React.useEffect(() => {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    if (isDark === null) {
      setIsDark(prefersDark)
    }
  }, [isDark])

  // Apply mode to html element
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
    <button
      onClick={() => setIsDark((prev) => !prev)}
      aria-label="Alternar entre modo claro e escuro"
      className="p-2 rounded-md hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  )
}

export default DarkModeToggle