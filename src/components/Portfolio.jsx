import { useEffect, useRef, useState } from "react"
import { Download, ExternalLink, Eye, Search, X } from "lucide-react"
import { defaultProjects } from "../data/defaultProjects"
import { firebaseConfigured } from "../lib/firebase"
import { filterProjects, formatBytes, safeUrl } from "../lib/projectUtils"
import { Input } from "./shadcn/input"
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
  const [isUpdating, setIsUpdating] = useState(firebaseConfigured)
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState("all")
  const [selected, setSelected] = useState(null)
  const [selectedImage, setSelectedImage] = useState(0)
  const modalRef = useRef(null)
  const closeButtonRef = useRef(null)

  useEffect(() => {
    if (!selected) return undefined
    const previouslyFocused = document.activeElement
    closeButtonRef.current?.focus()
    const onKey = (event) => {
      if (event.key === "Escape") setSelected(null)
      if (event.key !== "Tab" || !modalRef.current) return
      const focusable = modalRef.current.querySelectorAll(
        'a[href], button:not([disabled])',
      )
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener("keydown", onKey)
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = ""
      previouslyFocused?.focus?.()
    }
  }, [selected])

  useEffect(() => {
    if (!firebaseConfigured) return undefined

    let active = true
    let unsubscribe

    import("../lib/publicService.js")
      .then(({ watchProjects }) => {
        if (!active) return
        unsubscribe = watchProjects(
          (nextProjects) => {
            setProjects(nextProjects)
            setIsUpdating(false)
          },
          () => {
            setLoadError("Não foi possível atualizar o portfólio online.")
            setIsUpdating(false)
          },
        )
      })
      .catch(() => {
        setLoadError("Não foi possível ligar ao portfólio online.")
        setIsUpdating(false)
      })

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [])

  const openProject = (project) => {
    setSelected({
      ...project,
      websiteUrl: safeUrl(project.websiteUrl),
      images: (Array.isArray(project.images) ? project.images : [])
        .filter((image) => safeUrl(image?.url)),
      installFiles: (Array.isArray(project.installFiles) ? project.installFiles : [])
        .filter((file) => safeUrl(file?.url)),
    })
    setSelectedImage(0)
  }

  const publishedProjects = projects.filter((project) => project.published !== false)
  const visibleProjects = filterProjects(publishedProjects, { search, filter })
  const filters = [
    { id: "all", label: "Todos" },
    { id: "download", label: "Com download" },
    { id: "website", label: "Com site" },
  ]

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
            {visibleProjects.length} de {publishedProjects.length}{" "}
            {publishedProjects.length === 1 ? "projeto" : "projetos"}
          </Badge>
        </div>

        <div className="portfolio-tools">
          <label className="portfolio-search">
            <Search size={16} aria-hidden="true" />
            <span className="sr-only">Pesquisar projetos</span>
            <Input
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Pesquisar projetos..."
              type="search"
              value={search}
            />
            {search && (
              <Button
                aria-label="Limpar pesquisa"
                onClick={() => setSearch("")}
                size="icon"
                type="button"
                variant="ghost"
              >
                <X size={15} aria-hidden="true" />
              </Button>
            )}
          </label>
          <div className="portfolio-filters" role="group" aria-label="Filtrar projetos">
            {filters.map(({ id, label }) => (
              <Button
                aria-pressed={filter === id}
                key={id}
                onClick={() => setFilter(id)}
                size="sm"
                type="button"
                variant={filter === id ? "default" : "outline"}
              >
                {label}
              </Button>
            ))}
          </div>
          {isUpdating && (
            <p className="portfolio-updating" role="status">A atualizar projetos...</p>
          )}
        </div>

        {loadError && publishedProjects.length === 0 && (
          <Alert className="portfolio-feedback" variant="destructive">
            <AlertDescription>{loadError}</AlertDescription>
          </Alert>
        )}
        {visibleProjects.length === 0 ? (
          <p className="portfolio-empty">
            {publishedProjects.length === 0
              ? "De momento, não existem projetos publicados."
              : "Nenhum projeto corresponde à pesquisa. Tente outras palavras ou limpe o filtro."}
          </p>
        ) : (
          <div className="portfolio-grid">
            {visibleProjects.map((project) => {
              const images = (Array.isArray(project.images) ? project.images : [])
                .filter((image) => safeUrl(image?.url))
              const installFiles = (Array.isArray(project.installFiles) ? project.installFiles : [])
                .filter((file) => safeUrl(file?.url))
              const websiteUrl = safeUrl(project.websiteUrl)

              return (
                <Card key={project.id || project.title} className="project-card">
                  {images.length > 0 ? (
                    <button
                      type="button"
                      className="project-card-media"
                      onClick={() => openProject(project)}
                      aria-label={`Ver detalhes de ${project.title}`}
                    >
                      <img
                        src={images[0].url}
                        alt={images[0].alt || `${project.title} — imagem principal`}
                        className="project-image-main"
                        decoding="async"
                        loading="lazy"
                      />
                      {images.length > 1 && (
                        <span className="project-image-count">{images.length} imagens</span>
                      )}
                    </button>
                  ) : (
                    <div className="project-card-placeholder" aria-hidden="true">
                      <span>{(project.title || "P").trim().charAt(0).toUpperCase()}</span>
                    </div>
                  )}
                  <CardHeader className="project-card-header">
                    <Badge className="project-type-badge" variant="secondary">Projeto</Badge>
                    <CardTitle>{project.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="project-card-content">
                    <p className="project-card-description">{project.description}</p>
                  </CardContent>
                  <CardFooter className="project-card-footer">
                    <Button
                      size="sm"
                      type="button"
                      variant="outline"
                      onClick={() => openProject(project)}
                    >
                      <Eye size={15} aria-hidden="true" /> Ver detalhes
                    </Button>
                    {websiteUrl && (
                      <Button asChild size="sm" variant="outline">
                        <a href={websiteUrl} rel="noreferrer" target="_blank">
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
                          download={file.name || "ficheiro"}
                          href={file.url}
                        >
                          <Download size={15} aria-hidden="true" />
                          Descarregar {file.name || "ficheiro"}
                          {file.size ? ` (${formatBytes(file.size)})` : ""}
                        </a>
                      </Button>
                    ))}
                  </CardFooter>
                </Card>
              )
            })}
          </div>
        )}
      </div>
      {selected && (
        <div
          className="project-modal-backdrop"
          role="presentation"
          onClick={() => setSelected(null)}
        >
          <div
            ref={modalRef}
            className="project-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Detalhes de ${selected.title}`}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              ref={closeButtonRef}
              type="button"
              className="project-modal-close"
              aria-label="Fechar detalhes"
              onClick={() => setSelected(null)}
            >
              <X size={18} aria-hidden="true" />
            </button>
            {Array.isArray(selected.images) && selected.images.length > 0 && (
              <div className="project-modal-gallery">
                <img
                  src={selected.images[Math.min(selectedImage, selected.images.length - 1)].url}
                  alt={selected.images[Math.min(selectedImage, selected.images.length - 1)].alt || `${selected.title} — imagem ${selectedImage + 1}`}
                  className="project-modal-image"
                />
                {selected.images.length > 1 && (
                  <div className="project-modal-thumbs">
                    {selected.images.map((image, index) => (
                      <button
                        key={image.path || image.url || index}
                        type="button"
                        className={index === selectedImage ? "is-active" : ""}
                        aria-label={`Ver imagem ${index + 1} de ${selected.title}`}
                        aria-pressed={index === selectedImage}
                        onClick={() => setSelectedImage(index)}
                      >
                        <img src={image.url} alt="" loading="lazy" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            <div className="project-modal-body">
              <Badge className="project-type-badge" variant="secondary">Projeto</Badge>
              <h3>{selected.title}</h3>
              <p>{selected.description}</p>
              <div className="project-modal-actions">
                {selected.websiteUrl && (
                  <Button asChild size="sm" variant="outline">
                    <a href={selected.websiteUrl} rel="noreferrer" target="_blank">
                      Visitar projeto <ExternalLink size={15} aria-hidden="true" />
                    </a>
                  </Button>
                )}
                {(Array.isArray(selected.installFiles) ? selected.installFiles : []).map((file, index) => (
                  <Button asChild key={file.path || file.url || index} size="sm">
                    <a aria-label={`Descarregar ${file.name || selected.title}`} download={file.name || "ficheiro"} href={file.url}>
                      <Download size={15} aria-hidden="true" />
                      Descarregar {file.name || "ficheiro"}
                      {file.size ? ` (${formatBytes(file.size)})` : ""}
                    </a>
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default Portfolio
