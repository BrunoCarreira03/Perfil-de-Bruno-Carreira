import { useEffect, useState } from "react"
import { Download, ExternalLink } from "lucide-react"
import { defaultProjects } from "../data/defaultProjects"
import { firebaseConfigured } from "../lib/firebase"
import { Alert, AlertDescription } from "./shadcn/alert"
import { Badge } from "./shadcn/badge"
import { Button } from "./shadcn/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./shadcn/card"

const Portfolio = () => {
  const [projects, setProjects] = useState(defaultProjects)
  const [loadError, setLoadError] = useState("")

  useEffect(() => {
    if (!firebaseConfigured) return undefined

    let active = true
    let unsubscribe

    import("../lib/publicService.js")
      .then(({ watchProjects }) => {
        if (!active) return
        unsubscribe = watchProjects(
          setProjects,
          () => setLoadError("Não foi possível atualizar o portfólio online."),
        )
      })
      .catch(() => setLoadError("Não foi possível ligar ao portfólio online."))

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [])

  const publishedProjects = projects.filter((project) => project.published !== false)

  return (
    <section
      className="site-section portfolio-section"
      id="portfolio"
      aria-labelledby="portfolio-heading"
    >
      <div className="site-container">
        <div className="section-heading">
          <div>
            <p className="section-kicker">Experiência prática</p>
            <h2 id="portfolio-heading">Projetos</h2>
            <p>Uma seleção de trabalhos e aplicações desenvolvidos em diferentes áreas.</p>
          </div>
          <Badge variant="outline">
            {publishedProjects.length} {publishedProjects.length === 1 ? "projeto" : "projetos"}
          </Badge>
        </div>

        {loadError && (
          <Alert className="portfolio-feedback" variant="destructive">
            <AlertDescription>{loadError}</AlertDescription>
          </Alert>
        )}
        {publishedProjects.length === 0 ? (
          <p className="portfolio-empty">De momento, não existem projetos publicados.</p>
        ) : (
          <div className="portfolio-grid">
            {publishedProjects.map((project) => {
              const images = Array.isArray(project.images) ? project.images : []
              const installFiles = Array.isArray(project.installFiles) ? project.installFiles : []

              return (
                <Card key={project.id || project.title} className="project-card">
                  <CardHeader className="project-card-header">
                    <Badge className="project-type-badge" variant="secondary">Projeto</Badge>
                    <CardTitle>{project.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="project-card-content">
                    <p className="project-card-description">{project.description}</p>
                    {images.length > 0 && (
                      <div className="project-image-gallery">
                        {images.map((image, index) => (
                          <img
                            key={image.path || image.url || `${project.id}-image-${index}`}
                            src={image.url}
                            alt={image.alt || `${project.title} — imagem ${index + 1}`}
                            className="project-image"
                            loading="lazy"
                          />
                        ))}
                      </div>
                    )}
                  </CardContent>
                  {(project.websiteUrl || installFiles.length > 0) && (
                    <CardFooter className="project-card-footer">
                      {project.websiteUrl && (
                        <Button asChild size="sm" variant="outline">
                          <a href={project.websiteUrl} rel="noreferrer" target="_blank">
                            Visitar projeto <ExternalLink size={15} aria-hidden="true" />
                          </a>
                        </Button>
                      )}
                      {installFiles.map((file, index) => (
                        <Button
                          asChild
                          key={file.path || file.url || `${project.id}-file-${index}`}
                          size="sm"
                        >
                          <a
                            aria-label={`Descarregar ${file.name || project.title}`}
                            download={file.name || true}
                            href={file.url}
                          >
                            <Download size={15} aria-hidden="true" />
                            Descarregar {file.name || "ficheiro"}
                          </a>
                        </Button>
                      ))}
                    </CardFooter>
                  )}
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}

export default Portfolio
