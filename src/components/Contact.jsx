import { useEffect, useState } from "react"
import { ContactRound, ExternalLink, Mail, Phone } from "lucide-react"
import { useFormValidation } from "../hooks/useFormValidation"
import { defaultContact } from "../data/defaultProjects"
import { firebaseConfigured } from "../lib/firebase"
import { Alert, AlertDescription } from "./shadcn/alert"
import { Button } from "./shadcn/button"
import { Card, CardContent, CardHeader, CardTitle } from "./shadcn/card"
import { Input } from "./shadcn/input"
import { Label } from "./shadcn/label"
import { Textarea } from "./shadcn/textarea"

const Contact = () => {
  const [formData, setFormData] = useState({
    nome: "",
    email: "",
    mensagem: "",
  })
  const [feedback, setFeedback] = useState({ message: "", type: "" })
  const [contactInfo, setContactInfo] = useState(defaultContact)
  const { errors, validateField, validateForm, clearFieldError } = useFormValidation()

  useEffect(() => {
    if (!firebaseConfigured) return undefined

    let active = true
    let unsubscribe

    import("../lib/publicService.js")
      .then(({ watchContact }) => {
        if (!active) return
        unsubscribe = watchContact(setContactInfo, () => {
          setFeedback({
            message: "Não foi possível atualizar os contactos online.",
            type: "error",
          })
        })
      })
      .catch(() => {
        setFeedback({
          message: "Não foi possível ligar aos contactos online.",
          type: "error",
        })
      })

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [])

  const handleInputChange = (event) => {
    const { name, value } = event.target
    setFormData((previous) => ({ ...previous, [name]: value }))
    clearFieldError(name)
  }

  const handleBlur = (event) => {
    validateField(event.target.name, event.target.value)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!validateForm(formData)) {
      setFeedback({
        message: "Por favor, corrija os erros antes de enviar.",
        type: "error",
      })
      return
    }

    // Sem backend de email neste alojamento: abrir o cliente de email do
    // visitante com a mensagem preparada, em vez de fingir um envio.
    const subject = encodeURIComponent(`Contacto do portfólio — ${formData.nome}`)
    const body = encodeURIComponent(
      `${formData.mensagem}\n\n— ${formData.nome} (${formData.email})`,
    )
    const destination = contactInfo.email || defaultContact.email
    window.location.href = `mailto:${destination}?subject=${subject}&body=${body}`
    setFeedback({
      message:
        "Abrimos o seu cliente de email com a mensagem preparada. Confirme o envio por lá — ou escreva diretamente para " +
        destination +
        ".",
      type: "success",
    })
  }

  const contactLinks = [
    contactInfo.email && {
      label: contactInfo.email,
      href: `mailto:${contactInfo.email}`,
      icon: Mail,
    },
    contactInfo.phone && {
      label: contactInfo.phone,
      href: `tel:${contactInfo.phone}`,
      icon: Phone,
    },
    contactInfo.githubUrl && {
      label: contactInfo.githubUrl.replace(/^https?:\/\//, ""),
      href: contactInfo.githubUrl,
      icon: ExternalLink,
    },
    contactInfo.linkedinUrl && {
      label: contactInfo.linkedinUrl.replace(/^https?:\/\//, ""),
      href: contactInfo.linkedinUrl,
      icon: ContactRound,
    },
  ].filter(Boolean)

  return (
    <section
      className="site-section contact-section"
      id="contact"
      aria-labelledby="contact-heading"
    >
      <div className="site-container">
        <div className="section-heading">
          <div>
            <p className="section-kicker">Vamos conversar</p>
            <h2 id="contact-heading">Contacto</h2>
            <p>Entre em contacto para colocar uma questão ou conversar sobre uma oportunidade.</p>
          </div>
        </div>

        <div className="contact-layout">
          <Card className="contact-card">
            <CardHeader className="contact-card-header">
              <CardTitle>Envie uma mensagem</CardTitle>
              <p>Os campos assinalados com * são obrigatórios.</p>
            </CardHeader>
            <CardContent className="contact-card-content">
              <form className="contact-form" id="contactForm" noValidate onSubmit={handleSubmit}>
                <div className="form-group">
                  <Label className="form-label" htmlFor="nome">
                    Nome <span className="required" aria-label="Campo obrigatório">*</span>
                  </Label>
                  <Input
                    aria-describedby="nome-error"
                    aria-invalid={Boolean(errors.nome)}
                    autoComplete="name"
                    className={errors.nome ? "error" : ""}
                    id="nome"
                    name="nome"
                    onBlur={handleBlur}
                    onChange={handleInputChange}
                    required
                    type="text"
                    value={formData.nome}
                  />
                  <span className="field-error" id="nome-error" role="alert">{errors.nome}</span>
                </div>

                <div className="form-group">
                  <Label className="form-label" htmlFor="email">
                    Email <span className="required" aria-label="Campo obrigatório">*</span>
                  </Label>
                  <Input
                    aria-describedby="email-error"
                    aria-invalid={Boolean(errors.email)}
                    autoComplete="email"
                    className={errors.email ? "error" : ""}
                    id="email"
                    name="email"
                    onBlur={handleBlur}
                    onChange={handleInputChange}
                    required
                    type="email"
                    value={formData.email}
                  />
                  <span className="field-error" id="email-error" role="alert">{errors.email}</span>
                </div>

                <div className="form-group">
                  <Label className="form-label" htmlFor="mensagem">
                    Mensagem <span className="required" aria-label="Campo obrigatório">*</span>
                  </Label>
                  <Textarea
                    aria-describedby="mensagem-error"
                    aria-invalid={Boolean(errors.mensagem)}
                    className={errors.mensagem ? "error" : ""}
                    id="mensagem"
                    name="mensagem"
                    onBlur={handleBlur}
                    onChange={handleInputChange}
                    required
                    rows={5}
                    value={formData.mensagem}
                  />
                  <span className="field-error" id="mensagem-error" role="alert">
                    {errors.mensagem}
                  </span>
                </div>

                <Button className="submit-btn" type="submit">
                  Preparar email
                </Button>

                {feedback.message && (
                  <Alert
                    className="form-feedback"
                    variant={feedback.type === "error" ? "destructive" : "default"}
                  >
                    <AlertDescription>{feedback.message}</AlertDescription>
                  </Alert>
                )}
              </form>
            </CardContent>
          </Card>

          <Card className="contact-card">
            <CardHeader className="contact-card-header">
              <CardTitle>Dados de contacto</CardTitle>
              <p>Escolha o canal mais conveniente.</p>
            </CardHeader>
            <CardContent className="contact-card-content">
              <div className="contact-links">
                {contactLinks.map(({ label, href, icon: Icon }) => (
                  <Button
                    asChild
                    className="contact-link"
                    key={href}
                    variant="ghost"
                  >
                    <a
                      href={href}
                      rel={href.startsWith("http") ? "noreferrer" : undefined}
                      target={href.startsWith("http") ? "_blank" : undefined}
                    >
                      <Icon size={17} aria-hidden="true" />
                      <span>{label}</span>
                    </a>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  )
}

export default Contact
