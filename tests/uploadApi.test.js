import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import test from "node:test"

const TOKEN = "token-de-teste-123456"

async function startServer() {
  const dataDir = await mkdtemp(path.join(tmpdir(), "perfil-uploads-"))
  const port = 18080 + Math.floor(Math.random() * 1000)
  const child = spawn(process.execPath, ["server/upload-api.mjs"], {
    cwd: path.resolve(import.meta.dirname, ".."),
    env: { ...process.env, PORT: String(port), DATA_DIR: dataDir, DATA_FILE: path.join(dataDir, "dados.json"), UPLOAD_TOKEN: TOKEN, ADMIN_USER: "admin", ADMIN_PASSWORD: "admin" },
    stdio: ["ignore", "pipe", "pipe"],
  })
  const base = `http://127.0.0.1:${port}`
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch(`${base}/health`)
      if (response.ok) return { base, child, dataDir }
    } catch {
      // servidor ainda a arrancar
    }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  child.kill()
  throw new Error("A API de uploads não arrancou.")
}

test("API de uploads: autenticação, upload, download, lista e eliminação", async (t) => {
  const { base, child, dataDir } = await startServer()
  t.after(async () => {
    child.kill()
    await rm(dataDir, { recursive: true, force: true })
  })

  const unauthorized = await fetch(`${base}/projects/teste/images`, {
    method: "POST",
    headers: { "Content-Type": "image/png", "X-File-Name": "foto.png" },
    body: Buffer.from("png-falso"),
  })
  assert.equal(unauthorized.status, 401)

  const upload = await fetch(`${base}/projects/teste/images`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      "Content-Type": "image/png",
      "X-File-Name": encodeURIComponent("foto teste.png"),
    },
    body: Buffer.from("conteudo-da-imagem"),
  })
  assert.equal(upload.status, 201)
  const asset = await upload.json()
  assert.equal(asset.name, "foto teste.png")
  assert.equal(asset.provider, "pi")
  assert.match(asset.path, /^projects\/teste\/images\/.+-foto-teste\.png$/)

  const download = await fetch(new URL(asset.url, base))
  assert.equal(download.status, 200)
  assert.equal(await download.text(), "conteudo-da-imagem")

  const list = await fetch(`${base}/list`, { headers: { Authorization: `Bearer ${TOKEN}` } })
  assert.equal((await list.json()).files.length, 1)

  const traversal = await fetch(`${base}/files/..%2f..%2fetc%2fpasswd`)
  assert.ok([400, 404].includes(traversal.status))

  const remove = await fetch(`${base}/files/${asset.path}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${TOKEN}` },
  })
  assert.equal(remove.status, 200)
  assert.equal((await fetch(new URL(asset.url, base))).status, 404)
})

test("API de uploads recusa não-imagens na pasta de imagens", async (t) => {
  const { base, child, dataDir } = await startServer()
  t.after(async () => {
    child.kill()
    await rm(dataDir, { recursive: true, force: true })
  })
  const response = await fetch(`${base}/projects/teste/images`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      "Content-Type": "application/zip",
      "X-File-Name": "ficheiro.zip",
    },
    body: Buffer.from("zip"),
  })
  assert.equal(response.status, 415)
})
