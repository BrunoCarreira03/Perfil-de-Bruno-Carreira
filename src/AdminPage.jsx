import { useEffect, useState } from "react"
import { AlertCircle, ArrowLeft, BriefcaseBusiness, ContactRound, FileText, LayoutDashboard, LogOut, ShieldCheck, UserRound } from "lucide-react"
import AdminLogin from "./components/admin/AdminLogin"
import ContactsManager from "./components/admin/ContactsManager"
import NotesManager from "./components/admin/NotesManager"
import ProfileManager from "./components/admin/ProfileManager"
import ProjectsManager from "./components/admin/ProjectsManager"
import { Button } from "./components/shadcn/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./components/shadcn/card"
import { clearSessionToken, fetchCurrentUser } from "./lib/api"
import "./styles/admin.css"

const sections = [
  { id: "overview", label: "Visão geral", icon: LayoutDashboard },
  { id: "projects", label: "Projetos", icon: BriefcaseBusiness },
  { id: "profile", label: "Perfil", icon: UserRound },
  { id: "contacts", label: "Contactos", icon: ContactRound },
  { id: "notes", label: "Notas", icon: FileText },
]

export default function AdminPage() {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [activeSection, setActiveSection] = useState("overview")
  const [accessError, setAccessError] = useState("")

  useEffect(() => {
    let active = true
    fetchCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser)
      })
      .catch((error) => {
        if (!active) return
        setUser(null)
        if (error.code === "api/unreachable") {
          setAccessError("Não foi possível ligar ao servidor. Confirme que o Raspberry Pi está ligado.")
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const logout = () => {
    clearSessionToken()
    setUser(null)
    setActiveSection("overview")
  }

  if (isLoading) {
    return (
      <main className="admin-login-page">
        <p className="admin-loading" role="status">A validar a sessão...</p>
      </main>
    )
  }

  if (!user) {
    return (
      <>
        {accessError && (
          <div className="admin-auth-error" role="alert">
            <AlertCircle size={17} aria-hidden="true" />
            {accessError}
          </div>
        )}
        <AdminLogin
          onLogin={(nextUser) => {
            setAccessError("")
            setUser(nextUser)
          }}
        />
      </>
    )
  }

  return (
    <div className="admin-root">
      <aside className="admin-sidebar">
        <a className="admin-brand" href="./backoffice" aria-label="Backoffice Bruno Carreira">
          <span className="admin-brand-mark">BC</span>
          <span><strong>Bruno Carreira</strong><small>Backoffice</small></span>
        </a>
        <nav aria-label="Navegação do backoffice" className="admin-nav">
          <p className="admin-nav-label">Gestão</p>
          {sections.map(({ id, label, icon: Icon }) => (
            <Button
              aria-current={activeSection === id ? "page" : undefined}
              className={`admin-nav-item${activeSection === id ? " is-active" : ""}`}
              key={id}
              onClick={() => setActiveSection(id)}
              size="sm"
              type="button"
              variant="ghost"
            >
              <Icon size={18} aria-hidden="true" />
              {label}
            </Button>
          ))}
        </nav>
        <a className="admin-back-link" href="./">
          <ArrowLeft size={16} aria-hidden="true" />
          Ver portfólio
        </a>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-title">
            <span className="admin-mobile-brand">BC</span>
            <span>{sections.find((section) => section.id === activeSection)?.label}</span>
          </div>
          <div className="admin-account">
            <span className="admin-account-email">{user}</span>
            <Button onClick={logout} size="sm" type="button" variant="outline">
              <LogOut size={15} aria-hidden="true" />
              Sair
            </Button>
          </div>
        </header>

        <div className="admin-content">
          {activeSection === "overview" && <Overview onNavigate={setActiveSection} />}
          {activeSection === "projects" && <ProjectsManager />}
          {activeSection === "profile" && <ProfileManager />}
          {activeSection === "contacts" && <ContactsManager />}
          {activeSection === "notes" && <NotesManager />}
        </div>
      </main>
    </div>
  )
}

function Overview({ onNavigate }) {
  return (
    <section className="admin-overview">
      <div className="admin-welcome">
        <p className="admin-eyebrow">Área de administração</p>
        <h1>Bem-vindo ao backoffice</h1>
        <p>Gira o conteúdo do portfólio, atualize os contactos e mantenha as suas notas organizadas.</p>
      </div>
      <div className="admin-overview-grid">
        {sections.slice(1).map(({ id, label, icon: Icon }) => (
          <Card className="admin-overview-card" key={id}>
            <CardHeader>
              <span className="admin-overview-icon"><Icon size={20} aria-hidden="true" /></span>
              <CardTitle>{label}</CardTitle>
              <CardDescription>
                {id === "projects" && "Publique projetos com descrições, imagens e ficheiros de instalação."}
                {id === "profile" && "Altere o nome, a função, a descrição e a foto do perfil."}
                {id === "contacts" && "Atualize os dados apresentados na página pública."}
                {id === "notes" && "Crie, edite e elimine notas privadas."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => onNavigate(id)} variant="outline">
                Abrir gestão <ArrowLeft className="admin-arrow-right" size={15} aria-hidden="true" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
      <p className="admin-security-note">
        <ShieldCheck size={16} aria-hidden="true" />
        Sessão validada pelo servidor do Raspberry Pi, onde ficam os dados e os ficheiros do portfólio.
      </p>
    </section>
  )
}
