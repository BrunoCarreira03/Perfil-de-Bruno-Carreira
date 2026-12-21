import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import test from "node:test"

const TOKEN = "token-de-teste-123456"

async function startServer() {
  const dir = await mkdtemp(path.join(tmpdir(), "perfil-api-"))
  const dataDir = path.join(dir, "uploads")
  const dataFile = path.join(dir, "dados.json")
  const port = 19080 + Math.floor(Math.random() * 900)
  const child = spawn(process.execPath, ["server/upload-api.mjs"], {
    cwd: path.resolve(import.meta.dirname, ".."),
    env: {
      ...process.env,
      PORT: String(port),
      DATA_DIR: dataDir,
      DATA_FILE: dataFile,
      UPLOAD_TOKEN: TOKEN,
      ADMIN_USER: "admin",
      ADMIN_PASSWORD: "admin",
    },
    stdio: ["ignore", "pipe", "pipe"],
  })
  const base = `http://127.0.0.1:${port}`
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch(`${base}/health`)
      if (response.ok) return { base, child, dir, dataFile }
    } catch {
      // servidor ainda a arrancar
    }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  child.kill()
  throw new Error("A API do perfil não arrancou.")
}

async function login(base, username = "admin", password = "admin") {
  const response = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  })
  return { response, body: await response.json() }
}

test("API do perfil: login, sessão, privacidade e CRUD", async (t) => {
  const { base, child, dir, dataFile } = await startServer()
  t.after(async () => {
    child.kill()
    await rm(dir, { recursive: true, force: true })
  })

  // Login errado e certo; /me com e sem sessão.
  assert.equal((await login(base, "admin", "errada")).response.status, 401)
  assert.equal((await fetch(`${base}/api/auth/me`)).status, 401)
  const { response: loginResponse, body: loginBody } = await login(base)
  assert.equal(loginResponse.status, 200)
  assert.equal(loginBody.user, "admin")
  assert.ok(loginBody.token.includes("."))
  const auth = { Authorization: `Bearer ${loginBody.token}`, "Content-Type": "application/json" }
  const me = await fetch(`${base}/api/auth/me`, { headers: auth })
  assert.equal(me.status, 200)
  assert.equal((await me.json()).user, "admin")
  assert.equal(
    (await fetch(`${base}/api/auth/me`, { headers: { Authorization: "Bearer token-falso" } })).status,
    401,
  )

  // Endpoints admin sem token: 401.
  for (const route of ["/api/admin/projects", "/api/admin/notes"]) {
    assert.equal((await fetch(`${base}${route}`)).status, 401, route)
  }

  // Seed legado só uma vez.
  const seed = await fetch(`${base}/api/admin/projects/seed`, {
    method: "POST",
    headers: auth,
    body: JSON.stringify({
      projects: [{ id: "legado-1", title: "Projeto legado", published: true, images: [], installFiles: [] }],
    }),
  })
  assert.equal((await seed.json()).seeded, true)
  const seedAgain = await fetch(`${base}/api/admin/projects/seed`, {
    method: "POST",
    headers: auth,
    body: JSON.stringify({ projects: [{ id: "legado-2", title: "Não entra" }] }),
  })
  assert.equal((await seedAgain.json()).seeded, false)

  // Rascunho não aparece no público; publicado aparece.
  const draft = await fetch(`${base}/api/admin/projects/rascunho-teste`, {
    method: "PUT",
    headers: auth,
    body: JSON.stringify({ title: "Rascunho secreto", published: false, images: [], installFiles: [] }),
  })
  assert.equal(draft.status, 200)
  const publicProjects = await (await fetch(`${base}/api/public/projects`)).json()
  assert.deepEqual(publicProjects.projects.map((p) => p.id), ["legado-1"])
  assert.equal(publicProjects.legacyImported, true)
  const adminProjects = await (await fetch(`${base}/api/admin/projects`, { headers: auth })).json()
  assert.equal(adminProjects.projects.length, 2)

  // Projeto sem título é recusado; chaves perigosas não são guardadas.
  assert.equal(
    (await fetch(`${base}/api/admin/projects/sem-titulo`, {
      method: "PUT", headers: auth, body: JSON.stringify({ title: "  " }),
    })).status,
    400,
  )
  const polluted = await fetch(`${base}/api/admin/projects/legado-1`, {
    method: "PUT",
    headers: auth,
    body: JSON.stringify({ title: "Projeto legado", published: true, "__proto__": { x: 1 }, extra: "fora" }),
  })
  const pollutedBody = await polluted.json()
  assert.equal(pollutedBody.project.extra, undefined)

  // Perfil e contactos públicos depois de guardados.
  await fetch(`${base}/api/admin/profile`, {
    method: "PUT", headers: auth,
    body: JSON.stringify({ name: "Bruno Teste", role: "Técnico", highlights: ["Web"] }),
  })
  assert.equal((await (await fetch(`${base}/api/public/profile`)).json()).profile.name, "Bruno Teste")
  await fetch(`${base}/api/admin/contact`, {
    method: "PUT", headers: auth,
    body: JSON.stringify({ email: "teste@exemplo.pt", githubUrl: "", phone: "", linkedinUrl: "" }),
  })
  assert.equal((await (await fetch(`${base}/api/public/contact`)).json()).contact.email, "teste@exemplo.pt")

  // Notas: CRUD completo e nunca públicas.
  const created = await fetch(`${base}/api/admin/notes`, {
    method: "POST", headers: auth, body: JSON.stringify({ title: "Nota teste", content: "conteúdo" }),
  })
  assert.equal(created.status, 201)
  const note = (await created.json()).note
  const notes = await (await fetch(`${base}/api/admin/notes`, { headers: auth })).json()
  assert.equal(notes.notes.length, 1)
  const publicText = JSON.stringify(await (await fetch(`${base}/api/public/projects`)).json())
  assert.ok(!publicText.includes("Nota teste"))
  const updated = await fetch(`${base}/api/admin/notes/${note.id}`, {
    method: "PUT", headers: auth, body: JSON.stringify({ title: "Nota editada", content: "novo" }),
  })
  assert.equal((await updated.json()).note.title, "Nota editada")

  // Upload com token de sessão (sem token de upload à parte) e URL relativa.
  const upload = await fetch(`${base}/projects/legado-1/images`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${loginBody.token}`,
      "Content-Type": "image/png",
      "X-File-Name": "foto.png",
    },
    body: Buffer.from("png-falso"),
  })
  assert.equal(upload.status, 201)
  const asset = await upload.json()
  assert.match(asset.url, /^\/files\/projects\/legado-1\/images\//)
  assert.equal((await fetch(`${base}${asset.url}`)).status, 200)
  assert.equal(
    (await fetch(`${base}/files/${asset.path}`, { method: "DELETE", headers: auth })).status,
    200,
  )

  // Apagar nota e rascunho; dados persistidos em JSON.
  assert.equal((await fetch(`${base}/api/admin/notes/${note.id}`, { method: "DELETE", headers: auth })).status, 200)
  assert.equal((await fetch(`${base}/api/admin/projects/rascunho-teste`, { method: "DELETE", headers: auth })).status, 200)
  const saved = JSON.parse(await readFile(dataFile, "utf8"))
  assert.equal(saved.notes.length, 0)
  assert.equal(saved.projects.length, 1)
  assert.equal(saved.legacyImported, true)
})
