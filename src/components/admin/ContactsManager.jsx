import { useEffect, useState } from "react"
import { Save } from "lucide-react"
import { defaultContact } from "../../data/defaultProjects"
import { saveContact, watchContact } from "../../lib/adminService"
import { Alert, AlertDescription } from "../shadcn/alert"
import { Button } from "../shadcn/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../shadcn/card"
import { Input } from "../shadcn/input"
import { Label } from "../shadcn/label"

export default function ContactsManager() {
  const [contact, setContact] = useState(defaultContact)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const [successMessage, setSuccessMessage] = useState("")

  useEffect(() => watchContact((savedContact) => {
    setContact(savedContact)
    setIsLoading(false)
  }, () => {
    setErrorMessage("Não foi possível carregar os contactos do servidor.")
    setIsLoading(false)
  }), [])

  const updateContact = (key, value) => {
    setContact((current) => ({ ...current, [key]: value }))
  }

  const save = async (event) => {
    event.preventDefault()
    setErrorMessage("")
    setSuccessMessage("")
    setIsSaving(true)

    try {
      await saveContact(contact)
      setSuccessMessage("Contactos atualizados com sucesso.")
    } catch {
      setErrorMessage("Não foi possível guardar os contactos. Confirme a sessão e tente novamente.")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="admin-section admin-section-narrow">
      <div className="admin-section-heading">
        <div>
          <p className="admin-eyebrow">Portfólio</p>
          <h2>Contactos</h2>
          <p>Atualize os contactos que aparecem na página pública.</p>
        </div>
      </div>
      {errorMessage && <Alert className="admin-feedback" variant="destructive"><AlertDescription>{errorMessage}</AlertDescription></Alert>}
      {successMessage && <Alert className="admin-feedback"><AlertDescription>{successMessage}</AlertDescription></Alert>}
      <Card className="admin-panel-card">
        <CardHeader>
          <CardTitle>Informações de contacto</CardTitle>
          <CardDescription>Os campos vazios não são apresentados no portfólio.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="admin-empty-state">A carregar contactos...</p>
          ) : (
            <form className="admin-form" onSubmit={save}>
              <div className="admin-field">
                <Label htmlFor="contact-email">Email</Label>
                <Input
                  id="contact-email"
                  onChange={(event) => updateContact("email", event.target.value)}
                  required
                  type="email"
                  value={contact.email || ""}
                />
              </div>
              <div className="admin-field">
                <Label htmlFor="contact-phone">Telefone</Label>
                <Input
                  id="contact-phone"
                  onChange={(event) => updateContact("phone", event.target.value)}
                  type="tel"
                  value={contact.phone || ""}
                />
              </div>
              <div className="admin-field">
                <Label htmlFor="contact-github">GitHub</Label>
                <Input
                  id="contact-github"
                  onChange={(event) => updateContact("githubUrl", event.target.value)}
                  required
                  type="url"
                  value={contact.githubUrl || ""}
                />
              </div>
              <div className="admin-field">
                <Label htmlFor="contact-linkedin">LinkedIn</Label>
                <Input
                  id="contact-linkedin"
                  onChange={(event) => updateContact("linkedinUrl", event.target.value)}
                  type="url"
                  value={contact.linkedinUrl || ""}
                />
              </div>
              <Button disabled={isSaving} type="submit">
                <Save size={16} aria-hidden="true" />
                {isSaving ? "A guardar..." : "Guardar contactos"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
