import { useState } from "react"
import { sendPasswordResetEmail, signInWithEmailAndPassword } from "firebase/auth"
import { ArrowRight, LockKeyhole } from "lucide-react"
import { Button } from "../shadcn/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../shadcn/card"
import { Input } from "../shadcn/input"
import { Label } from "../shadcn/label"

const getLoginError = (error) => {
  if (error.code === "auth/invalid-credential" || error.code === "auth/wrong-password") {
    return "Email ou palavra-passe incorretos. Se ainda não criou a conta no Firebase Authentication, consulte as instruções no README."
  }
  if (error.code === "auth/user-not-found") {
    return "Esta conta ainda não existe no Firebase Authentication. Crie o utilizador administrador no Firebase Console."
  }
  if (error.code === "auth/user-disabled") {
    return "Esta conta está desativada no Firebase Authentication. Verifique o estado do utilizador no Firebase Console."
  }
  if (error.code === "auth/operation-not-allowed") {
    return "O método Email/Password não está ativo em Firebase Authentication."
  }
  if (error.code === "auth/unauthorized-domain") {
    return "Este domínio não está autorizado em Firebase Authentication. Adicione localhost aos domínios autorizados."
  }
  if (error.code === "auth/invalid-api-key" || error.code === "auth/api-key-not-valid") {
    return "A chave Firebase no .env é inválida. Confirme a configuração e reinicie o servidor Vite."
  }
  if (error.code === "auth/too-many-requests") {
    return "Demasiadas tentativas. Aguarde um pouco e tente novamente."
  }
  if (error.code === "auth/network-request-failed") {
    return "Sem ligação ao Firebase. Verifique a sua ligação à internet."
  }
  return `Não foi possível iniciar sessão${error.code ? ` (${error.code})` : ""}. Consulte a configuração do Firebase Authentication.`
}

export default function AdminLogin({ auth }) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errorMessage, setErrorMessage] = useState("")
  const [resetMessage, setResetMessage] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isResetting, setIsResetting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setErrorMessage("")
    setResetMessage("")
    setIsSubmitting(true)

    try {
      await signInWithEmailAndPassword(auth, email.trim(), password)
    } catch (error) {
      setErrorMessage(getLoginError(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handlePasswordReset = async () => {
    setErrorMessage("")
    setResetMessage("")
    if (!email.trim()) {
      setErrorMessage("Introduza o email da conta para receber a ligação de recuperação.")
      return
    }

    setIsResetting(true)
    try {
      await sendPasswordResetEmail(auth, email.trim())
      setResetMessage("Se existir uma conta para este email, receberá uma ligação para redefinir a palavra-passe.")
    } catch (error) {
      setErrorMessage(getLoginError(error))
    } finally {
      setIsResetting(false)
    }
  }

  return (
    <main className="admin-login-page">
      <Card className="admin-login-card">
        <CardHeader className="admin-login-header">
          <div className="admin-login-icon" aria-hidden="true">
            <LockKeyhole size={22} />
          </div>
          <CardTitle>Aceder ao backoffice</CardTitle>
          <CardDescription>Entre com a conta de administração do Firebase.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="admin-form" onSubmit={handleSubmit}>
            <div className="admin-field">
              <Label htmlFor="admin-email">Email</Label>
              <Input
                autoComplete="username"
                id="admin-email"
                onChange={(event) => setEmail(event.target.value)}
                required
                type="email"
                value={email}
              />
            </div>
            <div className="admin-field">
              <Label htmlFor="admin-password">Palavra-passe</Label>
              <Input
                autoComplete="current-password"
                id="admin-password"
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
            </div>
            {errorMessage && (
              <p className="admin-form-error" role="alert">
                {errorMessage}
              </p>
            )}
            {resetMessage && (
              <p className="admin-verification-message" role="status">
                {resetMessage}
              </p>
            )}
            <Button className="admin-submit-button" disabled={isSubmitting} type="submit">
              {isSubmitting ? "A validar..." : "Iniciar sessão"}
              {!isSubmitting && <ArrowRight size={16} aria-hidden="true" />}
            </Button>
            <Button
              className="admin-submit-button"
              disabled={isSubmitting || isResetting}
              onClick={handlePasswordReset}
              type="button"
              variant="outline"
            >
              {isResetting ? "A enviar ligação..." : "Recuperar palavra-passe"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
