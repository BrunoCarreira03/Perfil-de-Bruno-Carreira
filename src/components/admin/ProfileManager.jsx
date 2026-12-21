import { useEffect, useState } from "react"
import { ImagePlus, Save } from "lucide-react"
import { saveProfile, watchProfile } from "../../lib/adminService"
import { defaultProfile } from "../../lib/profile"
import { getUploadToken, setUploadToken, usePiUploads } from "../../lib/uploadConfig"
import { Alert, AlertDescription } from "../shadcn/alert"
import { Button } from "../shadcn/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../shadcn/card"
import { Input } from "../shadcn/input"
import { Label } from "../shadcn/label"
import { Textarea } from "../shadcn/textarea"

const friendlyError = (error) => {
  if (error?.code === "permission-denied") {
    return "O Firebase recusou a gravação. Confirme o email de administração e as regras publicadas."
  }
  if (error?.code === "pi/missing-token") {
    return "Introduza o token de upload do servidor (Raspberry Pi) antes de guardar a foto."
  }
  if (error?.code === "pi/unauthorized") {
    return "O servidor recusou o token de upload. Confirme o token e tente novamente."
  }
  if (error?.code === "pi/unreachable") {
    return "Não foi possível ligar ao servidor de uploads. Confirme que o Raspberry Pi está ligado e na mesma rede/Tailscale."
  }
  return "Não foi possível guardar o perfil. Tente novamente."
}

export default function ProfileManager() {
  const [values, setValues] = useState(() => ({
    ...defaultProfile,
    highlights: defaultProfile.highlights.join("\n"),
  }))
  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState("")
  const [uploadToken, setUploadTokenState] = useState(getUploadToken)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const [successMessage, setSuccessMessage] = useState("")

  useEffect(
    () =>
      watchProfile(
        (profile) => {
          setValues({ ...profile, highlights: profile.highlights.join("\n") })
          setIsLoading(false)
        },
        () => {
          setErrorMessage("Não foi possível carregar o perfil do Firebase.")
          setIsLoading(false)
        },
      ),
    [],
  )

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview("")
      return undefined
    }
    const url = URL.createObjectURL(avatarFile)
    setAvatarPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [avatarFile])

  const update = (key, value) => setValues((current) => ({ ...current, [key]: value }))

  const selectAvatar = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    if (!file.type.startsWith("image/")) {
      setErrorMessage("A foto do perfil tem de ser uma imagem.")
      return
    }
    if (file.size >= 10 * 1024 * 1024) {
      setErrorMessage("A foto do perfil deve ter menos de 10 MB.")
      return
    }
    setErrorMessage("")
    setAvatarFile(file)
  }

  const save = async (event) => {
    event.preventDefault()
    setErrorMessage("")
    setSuccessMessage("")
    setIsSaving(true)
    try {
      const saved = await saveProfile(values, avatarFile)
      setValues({ ...saved, highlights: saved.highlights.join("\n") })
      setAvatarFile(null)
      setSuccessMessage("Perfil atualizado. A página pública já mostra os novos dados.")
    } catch (error) {
      setErrorMessage(friendlyError(error))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="admin-section admin-section-narrow">
      <div className="admin-section-heading">
        <div>
          <p className="admin-eyebrow">Portfólio</p>
          <h2>Perfil</h2>
          <p>Altere o nome, a função, a descrição e a foto apresentados na página pública.</p>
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
      <Card className="admin-panel-card">
        <CardHeader>
          <CardTitle>Descrição do perfil</CardTitle>
          <CardDescription>
            Estes dados aparecem no topo do portfólio. Campos vazios voltam aos valores atuais.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="admin-empty-state">A carregar perfil...</p>
          ) : (
            <form className="admin-form" onSubmit={save}>
              <div className="admin-profile-avatar-row">
                <img
                  alt="Foto atual do perfil"
                  className="admin-profile-avatar"
                  src={avatarPreview || values.avatarUrl}
                />
                <div className="admin-field">
                  <Label htmlFor="profile-avatar">
                    <ImagePlus size={16} aria-hidden="true" /> Foto do perfil (máx. 10 MB)
                  </Label>
                  <Input
                    accept="image/*"
                    id="profile-avatar"
                    onChange={selectAvatar}
                    type="file"
                  />
                  <span className="admin-field-hint">
                    {avatarFile
                      ? `Nova foto: ${avatarFile.name} — fica ativa ao guardar.`
                      : "Sem foto nova, mantém-se a atual."}
                  </span>
                </div>
              </div>

              <div className="admin-field">
                <Label htmlFor="profile-name">Nome</Label>
                <Input
                  id="profile-name"
                  maxLength={80}
                  onChange={(event) => update("name", event.target.value)}
                  required
                  value={values.name}
                />
              </div>
              <div className="admin-field">
                <Label htmlFor="profile-role">Função / título</Label>
                <Input
                  id="profile-role"
                  maxLength={120}
                  onChange={(event) => update("role", event.target.value)}
                  required
                  value={values.role}
                />
              </div>
              <div className="admin-field">
                <Label htmlFor="profile-eyebrow">Texto curto acima do nome</Label>
                <Input
                  id="profile-eyebrow"
                  maxLength={120}
                  onChange={(event) => update("eyebrow", event.target.value)}
                  value={values.eyebrow}
                />
              </div>
              <div className="admin-field">
                <Label htmlFor="profile-bio">Descrição</Label>
                <Textarea
                  id="profile-bio"
                  maxLength={2000}
                  onChange={(event) => update("bio", event.target.value)}
                  required
                  rows={6}
                  value={values.bio}
                />
                <span className="admin-field-hint">{values.bio.length}/2000 caracteres</span>
              </div>
              <div className="admin-field">
                <Label htmlFor="profile-highlights">Áreas de trabalho (uma por linha)</Label>
                <Textarea
                  id="profile-highlights"
                  maxLength={400}
                  onChange={(event) => update("highlights", event.target.value)}
                  rows={3}
                  value={values.highlights}
                />
              </div>
              <div className="admin-field">
                <Label htmlFor="profile-github">GitHub</Label>
                <Input
                  id="profile-github"
                  onChange={(event) => update("githubUrl", event.target.value)}
                  type="url"
                  value={values.githubUrl}
                />
              </div>
              <div className="admin-field">
                <Label htmlFor="profile-linkedin">LinkedIn (opcional)</Label>
                <Input
                  id="profile-linkedin"
                  onChange={(event) => update("linkedinUrl", event.target.value)}
                  placeholder="https://www.linkedin.com/in/..."
                  type="url"
                  value={values.linkedinUrl}
                />
              </div>

              {usePiUploads && avatarFile && (
                <div className="admin-field">
                  <Label htmlFor="profile-upload-token">
                    Token de upload do servidor (Raspberry Pi)
                  </Label>
                  <Input
                    autoComplete="off"
                    id="profile-upload-token"
                    onChange={(event) => {
                      setUploadTokenState(event.target.value)
                      setUploadToken(event.target.value)
                    }}
                    placeholder="Token definido no servidor"
                    type="password"
                    value={uploadToken}
                  />
                  <span className="admin-field-hint">Guardado apenas nesta sessão do browser.</span>
                </div>
              )}

              <Button disabled={isSaving} type="submit">
                <Save size={16} aria-hidden="true" />
                {isSaving ? "A guardar..." : "Guardar perfil"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
