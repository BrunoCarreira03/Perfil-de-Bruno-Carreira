import React from 'react'
import { ArrowDown, Mail } from 'lucide-react'
import { Badge } from './shadcn/badge'
import { Button } from './shadcn/button'
import { Card, CardContent } from './shadcn/card'

const About = () => {
  return (
    <section className="site-section about-section" id="about" aria-labelledby="about-heading">
      <div className="site-container">
        <Card className="hero-card">
          <CardContent className="hero-content">
            <div className="hero-copy">
              <Badge className="hero-badge" variant="outline">Portfólio profissional</Badge>
              <p className="hero-eyebrow">Tecnologia, eletrónica e desenvolvimento</p>
              <h1 id="about-heading">Bruno Sebastião Carreira</h1>
              <p className="hero-role">
                Técnico de Eletrónica, Automação e Computadores
              </p>
              <p className="hero-description">
                Atualmente, estou a prosseguir os estudos em Tecnologias e Programação em Sistemas de Informação.
                Tenho experiência na criação e manutenção de websites, além de conhecimentos em eletrónica e
                automação. Procuro novos desafios e oportunidades de aprendizagem para continuar a crescer
                profissionalmente.
              </p>
              <ul className="hero-highlights" aria-label="Áreas de trabalho">
                <li>Desenvolvimento web</li>
                <li>Eletrónica e automação</li>
                <li>Aplicações com download</li>
              </ul>
              <div className="hero-actions">
                <Button asChild>
                  <a href="#portfolio">
                    Explorar projetos <ArrowDown size={16} aria-hidden="true" />
                  </a>
                </Button>
                <Button asChild variant="outline">
                  <a href="#contact">
                    <Mail size={16} aria-hidden="true" /> Contactar
                  </a>
                </Button>
              </div>
            </div>
            <div className="hero-image-shell">
              <img
                src="/img/img.jpg"
                alt="Retrato de Bruno Sebastião Carreira"
                loading="eager"
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  )
}

export default About
