import React from 'react'

const Portfolio = () => {
  const projects = [
    {
      id: 1,
      title: "Criação de site para café",
      description: "Criação de um site responsivo para um café local, incluindo a exibição do menu, galeria de fotos e formulário de contacto.",
      image: "/img/cafe_site.jpeg",
      alt: "Captura de ecrã do website criado para café"
    },
    {
      id: 2,
      title: "Criação de site para empresa de stands",
      description: "Criação de um site institucional para uma empresa de stands, incluindo a exibição dos produtos e serviços, galeria de fotos e formulário de contacto.",
      image: "/img/stand_site.jpg",
      alt: "Captura de ecrã do website criado para empresa de stands"
    },
    {
      id: 3,
      title: "Aplicação de Alarme",
      description: "Aplicação de alarme com funcionalidades avançadas desenvolvida para dispositivos móveis.",
      image: "/img/alarme.jpg",
      alt: "Captura de ecrã da aplicação de alarme",
      downloadUrl: "/projetos/app-debug.apk",
      downloadLabel: "Descarregar aplicação de alarme"
    },
    {
      id: 4,
      title: "Aplicação de Receitas",
      description: "Aplicação de receitas com funcionalidades completas desenvolvida para computador.",
      image: "/img/receitas.jpg",
      alt: "Captura de ecrã da aplicação de receitas",
      downloadUrl: "/projetos/Aplicativo de Receitas.zip",
      downloadLabel: "Descarregar aplicação de receitas"
    },
    {
      id: 5,
      title: "APP de Tarefas Mobile em Flutter",
      description: "Aplicação móvel de gestão de tarefas desenvolvida em Flutter com interface moderna e intuitiva.",
      downloadUrl: "/projetos/app-release.apk",
      downloadLabel: "Descarregar aplicação de tarefas"
    }
  ]

  return (
    <section id="portfolio" aria-labelledby="portfolio-heading">
      <h2 id="portfolio-heading">Portfólio</h2>
      <div className="portfolio-grid">
        {projects.map((project) => (
          <article key={project.id} className="project-card">
            <h3>{project.title}</h3>
            <p>{project.description}</p>
            {project.image && (
              <img 
                src={project.image} 
                alt={project.alt} 
                className="project-image" 
                loading="lazy"
              />
            )}
            {project.downloadUrl && (
              <a 
                href={project.downloadUrl} 
                download 
                className="download-btn" 
                aria-label={project.downloadLabel}
              >
                Download da Aplicação
              </a>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}

export default Portfolio
