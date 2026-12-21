import { useEffect, useState } from "react"
import { onAuthStateChanged, reload, sendEmailVerification, signOut } from "firebase/auth"
import { AlertCircle, ArrowLeft, BriefcaseBusiness, ContactRound, FileText, LayoutDashboard, LogOut, ShieldCheck, UserRound } from "lucide-react"
import AdminLogin from "./components/admin/AdminLogin"
import ContactsManager from "./components/admin/ContactsManager"
import NotesManager from "./components/admin/NotesManager"
import ProfileManager from "./components/admin/ProfileManager"
import ProjectsManager from "./components/admin/ProjectsManager"
import { Button } from "./components/shadcn/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./components/shadcn/card"
import { adminConfigured, adminEmail, missingAdminConfig } from "./lib/firebase"
import { auth } from "./lib/adminFirebase"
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
  const [isLoading, setIsLoading] = useState(adminConfigured)
  const [activeSection, setActiveSection] = useState("overview")
  const [accessError, setAccessError] = useState("")
  const [verificationMessage, setVerificationMessage] = useState("")
  const [isVerifying, setIsVerifying] = useState(false)

  useEffect(() => {
    if (!adminConfigured) return undefined

    return onAuthStateChanged(auth, (session) => {
      if (!session) {
        setUser(null)
        setIsLoading(false)
        return
      }

      if ((session.email || "").toLowerCase() !== adminEmail) {
        setUser(null)
        setAccessError("Esta conta não está autorizada para o backoffice.")
        setIsLoading(false)
        signOut(auth).catch((error) => console.error("Não foi possível terminar a sessão:", error))
        return
      }

      setAccessError("")
      setUser(session)
      setIsLoading(false)
    })
  }, [])

  const logout = async () => {
    try {
      await signOut(auth)
      setActiveSection("overview")
    } catch (error) {
      setAccessError("Não foi possível terminar a sessão. Tente novamente.")
      console.error("Falha ao terminar a sessão do Firebase:", error)
    }
  }

  const resendVerification = async () => {
    setVerificationMessage("")
    setIsVerifying(true)
    try {
      await sendEmailVerification(user)
      setVerificationMessage("Enviámos uma nova ligação de verificação para o seu email.")
    } catch {
      setVerificationMessage("Não foi possível enviar o email. Confirme a configuração do Firebase Auth.")
    } finally {
      setIsVerifying(false)
    }
  }

  const confirmVerification = async () => {
    setVerificationMessage("")
    setIsVerifying(true)
    try {
      await reload(user)
      await user.getIdToken(true)
      if (auth.currentUser?.emailVerified) {
        setUser(auth.currentUser)
      } else {
        setVerificationMessage("O email ainda não foi verificado. Abra a ligação recebida e tente novamente.")
      }
    } catch {
      setVerificationMessage("Não foi possível confirmar a verificação. Tente novamente.")
    } finally {
      setIsVerifying(false)
    }
  }

  if (!adminConfigured) {
    return <ConfigurationNotice missing={missingAdminConfig} />
  }

  if (isLoading) {
    return (
      <main className="admin-login-page">
        <p className="admin-loading" role="status">A ligar ao Firebase...</p>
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
        <AdminLogin auth={auth} />
      </>
    )
  }

  if (!user.emailVerified) {
    return (
      <main className="admin-login-page">
        <Card className="admin-login-card">
          <CardHeader className="admin-login-header">
            <div className="admin-login-icon" aria-hidden="true"><ShieldCheck size={23} /></div>
            <CardTitle>Verifique o seu email</CardTitle>
            <CardDescription>
              Confirme o endereço {user.email} antes de gerir conteúdos.
            </CardDescription>
          </CardHeader>
          <CardContent className="admin-verification-actions">
            {verificationMessage && <p className="admin-verification-message" role="status">{verificationMessage}</p>}
            <Button disabled={isVerifying} onClick={resendVerification} type="button" variant="outline">
              Reenviar email
            </Button>
            <Button disabled={isVerifying} onClick={confirmVerification} type="button">
              Já verifiquei
            </Button>
            <Button onClick={logout} type="button" variant="ghost">Terminar sessão</Button>
          </CardContent>
        </Card>
      </main>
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
            <span className="admin-account-email">{user.email}</span>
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

function ConfigurationNotice({ missing }) {
  return (
    <main className="admin-login-page">
      <Card className="admin-login-card admin-config-card">
        <CardHeader className="admin-login-header">
          <div className="admin-login-icon" aria-hidden="true"><AlertCircle size={23} /></div>
          <CardTitle>Configuração Firebase necessária</CardTitle>
          <CardDescription>O painel não está ligado a um projeto Firebase.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="admin-config-copy">Preencha o ficheiro <code>.env</code> com as configurações em falta:</p>
          <ul className="admin-config-list">
            {missing.map((key) => <li key={key}><code>{key}</code></li>)}
          </ul>
          <p className="admin-config-copy">Consulte o README para configurar Firebase Auth, Firestore, Storage e regras de acesso.</p>
          <Button asChild className="admin-submit-button" variant="outline">
            <a href="./">Voltar ao portfólio <ArrowLeft size={15} aria-hidden="true" /></a>
          </Button>
        </CardContent>
      </Card>
    </main>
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
        Sessão protegida por Firebase Authentication. As alterações só ficam disponíveis após verificar o email.
      </p>
    </section>
  )
}
