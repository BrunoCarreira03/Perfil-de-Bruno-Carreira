import { useEffect } from 'react'

export const useScrollAnimations = () => {
  useEffect(() => {
    const animatedElements = document.querySelectorAll('.project-card, .about-content, #contactForm')
    
    if ('IntersectionObserver' in window) {
      const animationObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              entry.target.classList.add('animate-in')
            }
          })
        },
        {
          threshold: 0.1,
          rootMargin: '0px 0px -50px 0px'
        }
      )

      animatedElements.forEach(el => animationObserver.observe(el))

      // Cleanup
      return () => {
        animatedElements.forEach(el => animationObserver.unobserve(el))
      }
    }
  }, [])
}
