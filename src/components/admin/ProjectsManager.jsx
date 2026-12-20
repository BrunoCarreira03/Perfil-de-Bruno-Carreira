import { useEffect, useState } from "react"
import { FileArchive, ImagePlus, Pencil, Trash2, Upload, X } from "lucide-react"
import {
  deleteProject as removeProject,
  saveProject,
  seedLegacyProjectsIfNeeded,
  watchProjects,
} from "../../lib/adminService"
import { Alert, AlertDescription } from "../shadcn/alert"
import { Badge } from "../shadcn/badge"
import { Button } from "../shadcn/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../shadcn/card"
import { Checkbox } from "../shadcn/checkbox"
import { Input } from "../shadcn/input"
import { Label } from "../shadcn/label"
import { Textarea } from "../shadcn/textarea"

const emptyValues = () => ({
  title: "",
  description: "",
  websiteUrl: "",
  published: true,
  images: [],
  installFiles: [],
})

const friendlyError = (error) => {
  if (error.code === "permission-denied") {
    return "A operação foi recusada pelas regras do Firebase. Confirme o email de administração e publique as regras."
  }
  if (error.code === "storage/unauthorized") {
    return "O Firebase Storage recusou o ficheiro. Verifique as regras e o tamanho permitido."
  }
  return "Não foi possível carregar ou guardar os projetos. Tente novamente."
}

export default function ProjectsManager() {
  const [projects, setProjects] = useState([])
  const [values, setValues] = useState(emptyValues)
  const [selectedProject, setSelectedProject] = useState(null)
  const [images, setImages] = useState([])
  const [installers, setInstallers] = useState([])
  const [removedAssets, setRemovedAssets] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const [successMessage, setSuccessMessage] = useState("")

  useEffect(() => {
    let cancelled = false
    let unsubscribe

    seedLegacyProjectsIfNeeded()
      .then(() => {
        if (cancelled) return
        unsubscribe = watchProjects(
          (nextProjects) => {
            setProjects(nextProjects)
            setIsLoading(false)
          },
          (error) => {
            setErrorMessage(friendlyError(error))
            setIsLoading(false)
          },
        )
      })
      .catch((error) => {
        setErrorMessage(friendlyError(error))
        setIsLoading(false)
      })

    return () => {
      cancelled = true
      unsubscribe?.()
    }
  }, [])

  const resetForm = () => {
    setSelectedProject(null)
    setValues(emptyValues())
    setImages([])
    setInstallers([])
    setRemovedAssets([])
    setErrorMessage("")
    setSuccessMessage("")
  }

  const editProject = (project) => {
    setSelectedProject(project)
    setValues({
      title: project.title || "",
      description: project.description || "",
      websiteUrl: project.websiteUrl || "",
      published: project.published !== false,
      images: project.images || [],
      installFiles: project.installFiles || [],
    })
    setImages([])
    setInstallers([])
    setRemovedAssets([])
    setErrorMessage("")
    setSuccessMessage("")
  }

  const updateValues = (key, value) => {
    setValues((current) => ({ ...current, [key]: value }))
  }

  const selectFiles = (event, kind) => {
    const selected = Array.from(event.target.files || [])
    const maxSize = kind === "images" ? 10 * 1024 * 1024 : 500 * 1024 * 1024
    const oversized = selected.find((file) => file.size >= maxSize)

    if (oversized) {
      setErrorMessage(
        kind === "images"
          ? "Cada imagem deve ter menos de 10 MB."
          : "Cada ficheiro de instalação deve ter menos de 500 MB.",
      )
      event.target.value = ""
      return
    }

    setErrorMessage("")
    if (kind === "images") setImages((current) => [...current, ...selected])
    else setInstallers((current) => [...current, ...selected])
    event.target.value = ""
  }

  const removeExistingAsset = (key, asset) => {
    updateValues(key, values[key].filter((item) => item !== asset))
    setRemovedAssets((current) => [...current, asset])
  }

  const save = async (event) => {
    event.preventDefault()
    setErrorMessage("")
    setSuccessMessage("")
    setIsSaving(true)

    try {
      const result = await saveProject({
        id: selectedProject?.id,
        values,
        images,
        installers,
        removedAssets,
        existing: selectedProject,
      })

      setSuccessMessage(
        result.cleanupErrors.length
          ? "Projeto guardado, mas alguns ficheiros antigos não puderam ser removidos."
          : "Projeto guardado com sucesso.",
      )
      setSelectedProject({ ...result.project, id: result.projectId })
      setValues((current) => ({
        ...current,
        images: result.project.images,
        installFiles: result.project.installFiles,
      }))
      setImages([])
      setInstallers([])
      setRemovedAssets([])
    } catch (error) {
      setErrorMessage(friendlyError(error))
    } finally {
      setIsSaving(false)
    }
  }

  const deleteSelectedProject = async (project) => {
    if (!window.confirm(`Eliminar o projeto “${project.title}” e os respetivos ficheiros?`)) return

    setErrorMessage("")
    setSuccessMessage("")
    try {
      const failures = await removeProject(project)
      setSuccessMessage(
        failures.length
          ? "Projeto eliminado, mas alguns ficheiros antigos não puderam ser removidos."
          : "Projeto eliminado.",
      )
      if (selectedProject?.id === project.id) resetForm()
    } catch (error) {
      setErrorMessage(friendlyError(error))
    }
  }

  return (
    <div className="admin-section">
      <div className="admin-section-heading">
        <div>
          <p className="admin-eyebrow">Conteúdo</p>
          <h2>Projetos</h2>
          <p>Adicione imagens, ficheiros de instalação e descrições ao portfólio.</p>
        </div>
      </div>

      {errorMessage && (
        <Alert className="admin-feedback" variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}
      {successMessage && (
        <Alert className="admin-feedback">
          <AlertDescription>{successMessage}</AlertDescription>
        </Alert>
      )}

      <div className="admin-project-layout">
        <Card className="admin-panel-card">
          <CardHeader>
            <CardTitle>{selectedProject ? "Editar projeto" : "Novo projeto"}</CardTitle>
            <CardDescription>
              Os projetos publicados ficam visíveis no portfólio.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="admin-form" onSubmit={save}>
              <div className="admin-field">
                <Label htmlFor="project-title">Nome do projeto</Label>
                <Input
                  id="project-title"
                  maxLength={100}
                  onChange={(event) => updateValues("title", event.target.value)}
                  required
                  value={values.title}
                />
              </div>
              <div className="admin-field">
                <Label htmlFor="project-description">Descrição</Label>
                <Textarea
                  id="project-description"
                  maxLength={2000}
                  onChange={(event) => updateValues("description", event.target.value)}
                  required
                  rows={5}
                  value={values.description}
                />
              </div>
              <div className="admin-field">
                <Label htmlFor="project-website">Ligação do projeto (opcional)</Label>
                <Input
                  id="project-website"
                  onChange={(event) => updateValues("websiteUrl", event.target.value)}
                  placeholder="https://..."
                  type="url"
                  value={values.websiteUrl}
                />
              </div>

              <div className="admin-upload-group">
                <Label htmlFor="project-images">
                  <ImagePlus size={16} aria-hidden="true" />
                  Imagens (máx. 10 MB por imagem)
                </Label>
                <Input
                  accept="image/*"
                  id="project-images"
                  multiple
                  onChange={(event) => selectFiles(event, "images")}
                  type="file"
                />
                <ExistingAssets
                  assets={values.images}
                  onRemove={(asset) => removeExistingAsset("images", asset)}
                />
                {images.map((file, index) => (
                  <PendingFile
                    key={`${file.name}-${file.lastModified}-${index}`}
                    file={file}
                    onRemove={() => setImages((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                  />
                ))}
              </div>

              <div className="admin-upload-group">
                <Label htmlFor="project-installers">
                  <FileArchive size={16} aria-hidden="true" />
                  Ficheiros de instalação (máx. 500 MB por ficheiro)
                </Label>
                <Input
                  id="project-installers"
                  multiple
                  onChange={(event) => selectFiles(event, "installers")}
                  type="file"
                />
                <ExistingAssets
                  assets={values.installFiles}
                  onRemove={(asset) => removeExistingAsset("installFiles", asset)}
                />
                {installers.map((file, index) => (
                  <PendingFile
                    key={`${file.name}-${file.lastModified}-${index}`}
                    file={file}
                    onRemove={() => setInstallers((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                  />
                ))}
              </div>

              <div className="admin-publish-toggle">
                <Checkbox
                  checked={values.published}
                  className="admin-publish-checkbox"
                  id="project-published"
                  onCheckedChange={(checked) => updateValues("published", checked)}
                />
                <Label htmlFor="project-published">Publicado no portfólio</Label>
              </div>

              <div className="admin-form-actions">
                <Button disabled={isSaving} type="submit">
                  <Upload size={16} aria-hidden="true" />
                  {isSaving ? "A guardar..." : "Guardar projeto"}
                </Button>
                {selectedProject && (
                  <Button onClick={resetForm} type="button" variant="outline">
                    Cancelar
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="admin-project-list">
          <div className="admin-list-heading">
            <h3>Projetos guardados</h3>
            <Badge variant="secondary">{projects.length}</Badge>
          </div>
          {isLoading ? (
            <p className="admin-empty-state">A carregar projetos...</p>
          ) : projects.length === 0 ? (
            <p className="admin-empty-state">Ainda não existem projetos. Crie o primeiro ao lado.</p>
          ) : (
            projects.map((project) => (
              <Card className="admin-project-item" key={project.id}>
                <CardContent className="admin-project-item-content">
                  {project.images?.[0]?.url ? (
                    <img alt="" className="admin-project-thumb" src={project.images[0].url} />
                  ) : (
                    <div className="admin-project-thumb admin-project-placeholder" aria-hidden="true">
                      <ImagePlus size={20} />
                    </div>
                  )}
                  <div className="admin-project-summary">
                    <strong>{project.title}</strong>
                    <span>{project.installFiles?.length || 0} ficheiros de instalação</span>
                    <Badge variant={project.published === false ? "outline" : "secondary"}>
                      {project.published === false ? "Rascunho" : "Publicado"}
                    </Badge>
                  </div>
                  <div className="admin-icon-actions">
                    <Button
                      aria-label={`Editar ${project.title}`}
                      onClick={() => editProject(project)}
                      size="icon"
                      type="button"
                      variant="ghost"
                    >
                      <Pencil size={16} />
                    </Button>
                    <Button
                      aria-label={`Eliminar ${project.title}`}
                      onClick={() => deleteSelectedProject(project)}
                      size="icon"
                      type="button"
                      variant="ghost"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

function ExistingAssets({ assets, onRemove }) {
  if (!assets.length) return null

  return (
    <ul className="admin-file-list">
      {assets.map((asset) => (
        <li key={`${asset.path || asset.url}-${asset.name}`}>
          <a href={asset.url} rel="noreferrer" target="_blank">{asset.name}</a>
          <Button
            aria-label={`Remover ${asset.name}`}
            onClick={() => onRemove(asset)}
            size="icon"
            type="button"
            variant="ghost"
          >
            <X size={15} />
          </Button>
        </li>
      ))}
    </ul>
  )
}

function PendingFile({ file, onRemove }) {
  return (
    <div className="admin-pending-file">
      <span>{file.name}</span>
      <Button aria-label={`Remover ${file.name}`} onClick={onRemove} size="icon" type="button" variant="ghost">
        <X size={15} />
      </Button>
    </div>
  )
}
