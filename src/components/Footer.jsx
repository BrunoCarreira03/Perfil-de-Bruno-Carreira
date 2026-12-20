import { Button } from "./shadcn/button"

const Footer = () => (
  <footer className="site-footer">
    <div className="site-container site-footer-content">
      <p>© {new Date().getFullYear()} Bruno Sebastião Carreira · Portfólio profissional</p>
      <Button asChild size="sm" variant="ghost">
        <a href="#about">Voltar ao início</a>
      </Button>
    </div>
  </footer>
)

export default Footer
