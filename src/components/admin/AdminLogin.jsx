import { useState } from "react"
import { ArrowRight, LockKeyhole } from "lucide-react"
import { login } from "../../lib/api"
import { Button } from "../shadcn/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../shadcn/card"
import { Input } from "../shadcn/input"
import { Label } from "../shadcn/label"

const getLoginError = (error) => {
  if (error.status === 401) return "Utilizador ou palavra-passe incorretos."
  if (error.status === 429) return "Demasiadas tentativas. Aguarde alguns minutos e tente novamente."
  if (error.code === "api/unreachable") {
    return "Não foi possível ligar ao servidor. Confirme que o Raspberry Pi está ligado."
  }
  return error.message || "Não foi possível iniciar sessão. Tente novamente."
}

export default function AdminLogin({ onLogin }) {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [errorMessage, setErrorMessage] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setErrorMessage("")
    setIsSubmitting(true)

    try {
      const user = await login(username, password)
      onLogin(user)
    } catch (error) {
      setErrorMessage(getLoginError(error))
    } finally {
      setIsSubmitting(false)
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
          <CardDescription>Entre com o utilizador de administração do servidor.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="admin-form" onSubmit={handleSubmit}>
            <div className="admin-field">
              <Label htmlFor="admin-username">Utilizador</Label>
              <Input
                autoComplete="username"
                id="admin-username"
                onChange={(event) => setUsername(event.target.value)}
                required
                type="text"
                value={username}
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
            <Button className="admin-submit-button" disabled={isSubmitting} type="submit">
              {isSubmitting ? "A validar..." : "Iniciar sessão"}
              {!isSubmitting && <ArrowRight size={16} aria-hidden="true" />}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
