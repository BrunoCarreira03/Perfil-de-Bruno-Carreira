import React from 'react'
import { ArrowDown, BriefcaseBusiness, CodeXml, Mail } from 'lucide-react'
import { defaultProfile } from '../lib/profile'
import { Badge } from './shadcn/badge'
import { Button } from './shadcn/button'
import { Card, CardContent } from './shadcn/card'

const About = ({ profile = defaultProfile }) => {
  return (
    <section className="site-section about-section" id="about" aria-labelledby="about-heading">
      <div className="site-container">
        <Card className="hero-card">
          <CardContent className="hero-content">
            <div className="hero-copy">
              <Badge className="hero-badge" variant="outline">Portfólio profissional</Badge>
              <p className="hero-eyebrow">{profile.eyebrow}</p>
              <h1 id="about-heading">{profile.name}</h1>
              <p className="hero-role">{profile.role}</p>
              <p className="hero-description">{profile.bio}</p>
              <ul className="hero-highlights" aria-label="Áreas de trabalho">
                {profile.highlights.map((highlight) => (
                  <li key={highlight}>{highlight}</li>
                ))}
              </ul>
              <div className="hero-actions">
                <Button asChild>
                  <a className="hero-btn-primary" href="#portfolio">
                    Explorar projetos <ArrowDown size={16} aria-hidden="true" />
                  </a>
                </Button>
                <Button asChild variant="outline">
                  <a className="hero-btn-secondary" href="#contact">
                    <Mail size={16} aria-hidden="true" /> Contactar
                  </a>
                </Button>
                {profile.githubUrl && (
                  <Button asChild variant="ghost">
                    <a className="hero-btn-secondary" href={profile.githubUrl} rel="noreferrer" target="_blank">
                      <CodeXml size={16} aria-hidden="true" /> GitHub
                    </a>
                  </Button>
                )}
                {profile.linkedinUrl && (
                  <Button asChild variant="ghost">
                    <a className="hero-btn-secondary" href={profile.linkedinUrl} rel="noreferrer" target="_blank">
                      <BriefcaseBusiness size={16} aria-hidden="true" /> LinkedIn
                    </a>
                  </Button>
                )}
              </div>
            </div>
            <div className="hero-image-shell">
              <img
                src={profile.avatarUrl}
                alt={`Retrato de ${profile.name}`}
                loading="eager"
                onError={(event) => {
                  if (!event.currentTarget.src.endsWith('/img/img.jpg')) {
                    event.currentTarget.src = '/img/img.jpg'
                  }
                }}
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  )
}

export default About
