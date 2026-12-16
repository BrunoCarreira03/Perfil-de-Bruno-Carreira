import { useEffect } from 'react'

export const useSmoothScrolling = () => {
  useEffect(() => {
    const handleClick = (e) => {
      const href = e.target.getAttribute('href')
      
      if (href && href.startsWith('#')) {
        e.preventDefault()
        const targetElement = document.querySelector(href)
        
        if (targetElement) {
          const headerHeight = document.querySelector('header').offsetHeight
          const targetPosition = targetElement.offsetTop - headerHeight - 20
          
          window.scrollTo({
            top: targetPosition,
            behavior: 'smooth'
          })
        }
      }
    }

    // Adicionar event listener para todos os links internos
    document.addEventListener('click', handleClick)

    // Cleanup
    return () => {
      document.removeEventListener('click', handleClick)
    }
  }, [])
}
