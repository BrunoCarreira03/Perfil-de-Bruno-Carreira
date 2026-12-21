#!/usr/bin/env node
// API do portfólio para correr no Raspberry Pi «server».
// Sem dependências (só biblioteca padrão do Node) e com streaming nos
// uploads, para funcionar bem num Pi com 1 GB de RAM.
//
// É a fonte de verdade do site: autenticação do backoffice, dados
// (projetos/perfil/contactos/notas em JSON) e ficheiros enviados.
//
// Variáveis de ambiente:
//   PORT            porta HTTP (predefinição 8080)
//   HOST            interface (predefinição 0.0.0.0)
//   DATA_DIR        pasta dos ficheiros (predefinição ./data/uploads)
//   DATA_FILE       ficheiro JSON dos dados (predefinição DATA_DIR/../dados.json)
//   UPLOAD_TOKEN    token secreto obrigatório para escrever/apagar ficheiros
//                   (também assina as sessões se SESSION_SECRET não existir)
//   ADMIN_USER      utilizador do backoffice (login estático)
//   ADMIN_PASSWORD  palavra-passe do backoffice (só no env do Pi, fora do Git)
//   SESSION_SECRET  segredo HMAC das sessões (opcional)
//   CORS_ORIGINS    origens permitidas separadas por vírgula (predefinição *)
//   PUBLIC_BASE_URL base pública para URLs de ficheiros (opcional; sem ela
//                   as URLs são relativas, /files/..., same-origin)
//
// Endpoints:
//   GET    /health
//   POST   /api/auth/login            {username,password} -> {token,user,expiresAt}
//   GET    /api/auth/me               (sessão)
//   GET    /api/public/projects       só publicados (+ legacyImported)
//   GET    /api/public/profile
//   GET    /api/public/contact
//   GET    /api/admin/projects        (sessão) todos, incl. rascunhos
//   PUT    /api/admin/projects/:id    (sessão)
//   DELETE /api/admin/projects/:id    (sessão)
//   POST   /api/admin/projects/seed   (sessão) só se ainda não importado
//   PUT    /api/admin/profile         (sessão)
//   PUT    /api/admin/contact         (sessão)
//   GET    /api/admin/notes           (sessão) privadas
//   POST   /api/admin/notes           (sessão)
//   PUT    /api/admin/notes/:id       (sessão)
//   DELETE /api/admin/notes/:id       (sessão)
//   POST   /projects/:projectId/:folder   corpo = ficheiro (raw), header X-File-Name
//   GET    /files/projects/:projectId/:folder/:fileName
//   DELETE /files/projects/:projectId/:folder/:fileName   (sessão ou token)
//   GET    /list                          (sessão ou token)

import { createServer } from "node:http"
import { createReadStream, createWriteStream } from "node:fs"
import { chmod, copyFile, mkdir, readFile, readdir, rename, stat, unlink, writeFile } from "node:fs/promises"
import { createHmac, timingSafeEqual, randomBytes } from "node:crypto"
import path from "node:path"
import { fileURLToPath } from "node:url"

const PORT = Number(process.env.PORT || 8080)
const HOST = process.env.HOST || "0.0.0.0"
const DATA_DIR = path.resolve(
  process.env.DATA_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), "data", "uploads"),
)
const DATA_FILE = path.resolve(process.env.DATA_FILE || path.join(DATA_DIR, "..", "dados.json"))
const UPLOAD_TOKEN = process.env.UPLOAD_TOKEN || ""
const ADMIN_USER = process.env.ADMIN_USER || ""
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || ""
const SESSION_SECRET = process.env.SESSION_SECRET || UPLOAD_TOKEN
const CORS_ORIGINS = (process.env.CORS_ORIGINS || "*").split(",").map((o) => o.trim())
const PUBLIC_BASE_URL = (process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "")
const SESSION_TTL_MS = 12 * 60 * 60 * 1000
const JSON_LIMIT = 1024 * 1024

const LIMITS = {
  images: 10 * 1024 * 1024,
  installers: 500 * 1024 * 1024,
}

const CONTENT_TYPES = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".pdf": "application/pdf",
  ".zip": "application/zip",
  ".apk": "application/vnd.android.package-archive",
  ".exe": "application/octet-stream",
  ".msi": "application/octet-stream",
  ".dmg": "application/octet-stream",
  ".txt": "text/plain; charset=utf-8",
}

if (!UPLOAD_TOKEN) {
  console.error("ERRO: defina UPLOAD_TOKEN (token secreto de escrita) antes de arrancar.")
  process.exit(1)
}
if (!ADMIN_USER || !ADMIN_PASSWORD) {
  console.error("AVISO: ADMIN_USER/ADMIN_PASSWORD não definidos; login do backoffice desativado.")
}

// ---------------------------------------------------------------- dados

const emptyData = () => ({ projects: [], profile: null, contact: null, notes: [], legacyImported: false })

let data = emptyData()
let persistQueue = Promise.resolve()

async function loadData() {
  await mkdir(path.dirname(DATA_FILE), { recursive: true })
  try {
    const parsed = JSON.parse(await readFile(DATA_FILE, "utf8"))
    data = {
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      profile: parsed.profile && typeof parsed.profile === "object" ? parsed.profile : null,
      contact: parsed.contact && typeof parsed.contact === "object" ? parsed.contact : null,
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      legacyImported: parsed.legacyImported === true,
    }
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error(`AVISO: não foi possível ler ${DATA_FILE} (${error.message}); a começar vazio.`)
    }
    data = emptyData()
  }
}

// Escrita atómica: tmp + rename, com cópia .bak do estado anterior.
function persist() {
  const snapshot = JSON.stringify(data, null, 2)
  persistQueue = persistQueue.then(async () => {
    const tmp = `${DATA_FILE}.tmp-${randomBytes(4).toString("hex")}`
    await writeFile(tmp, snapshot, { mode: 0o600 })
    await copyFile(DATA_FILE, `${DATA_FILE}.bak`).catch(() => {})
    await rename(tmp, DATA_FILE)
    await chmod(DATA_FILE, 0o600).catch(() => {})
  })
  return persistQueue
}

// ------------------------------------------------------------- validação

const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/

function cleanId(value) {
  const id = typeof value === "string" ? value.trim() : ""
  return ID_PATTERN.test(id) && id !== "." && id !== ".." ? id : null
}

function cleanText(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : ""
}

function cleanAsset(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  const url = cleanText(value.url, 2000)
  if (!url || /^(javascript|data|vbscript):/i.test(url)) return null
  return {
    name: cleanText(value.name, 255) || "ficheiro",
    path: cleanText(value.path, 500),
    url,
    size: Number.isFinite(value.size) && value.size >= 0 ? Math.floor(value.size) : 0,
    contentType: cleanText(value.contentType, 100),
    provider: cleanText(value.provider, 30),
  }
}

function cleanAssets(value) {
  if (!Array.isArray(value)) return []
  return value.slice(0, 50).map(cleanAsset).filter(Boolean)
}

function cleanProject(id, value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  const title = cleanText(value.title, 200)
  if (!title) return null
  const now = new Date().toISOString()
  return {
    id,
    title,
    description: cleanText(value.description, 10000),
    websiteUrl: cleanText(value.websiteUrl, 2000),
    published: value.published !== false,
    images: cleanAssets(value.images),
    installFiles: cleanAssets(value.installFiles),
    createdAt: cleanText(value.createdAt, 40) || now,
    updatedAt: now,
  }
}

function cleanProfile(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  const highlights = Array.isArray(value.highlights)
    ? value.highlights.map((item) => cleanText(item, 120)).filter(Boolean).slice(0, 6)
    : []
  return {
    name: cleanText(value.name, 120),
    role: cleanText(value.role, 200),
    eyebrow: cleanText(value.eyebrow, 200),
    bio: cleanText(value.bio, 5000),
    highlights,
    avatar: cleanAsset(value.avatar),
    avatarUrl: cleanText(value.avatarUrl, 2000),
    githubUrl: cleanText(value.githubUrl, 2000),
    linkedinUrl: cleanText(value.linkedinUrl, 2000),
    updatedAt: new Date().toISOString(),
  }
}

function cleanContact(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  return {
    email: cleanText(value.email, 200),
    githubUrl: cleanText(value.githubUrl, 2000),
    phone: cleanText(value.phone, 60),
    linkedinUrl: cleanText(value.linkedinUrl, 2000),
    updatedAt: new Date().toISOString(),
  }
}

function cleanNote(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  const title = cleanText(value.title, 200)
  const content = cleanText(value.content, 20000)
  if (!title && !content) return null
  return { title, content }
}

// ----------------------------------------------------------------- auth

function safeEqual(a, b) {
  const left = Buffer.from(String(a))
  const right = Buffer.from(String(b))
  if (left.length !== right.length) {
    // Comparar na mesma para não vazar o comprimento pelo tempo.
    timingSafeEqual(left, left)
    return false
  }
  return timingSafeEqual(left, right)
}

function signSession(username) {
  const payload = Buffer.from(
    JSON.stringify({ sub: username, iat: Date.now(), exp: Date.now() + SESSION_TTL_MS }),
  ).toString("base64url")
  const signature = createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url")
  return `${payload}.${signature}`
}

function verifySession(token) {
  const [payload, signature, extra] = String(token || "").split(".")
  if (!payload || !signature || extra) return null
  const expected = createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url")
  if (!safeEqual(signature, expected)) return null
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"))
    if (!parsed.sub || !Number.isFinite(parsed.exp) || parsed.exp < Date.now()) return null
    return parsed
  } catch {
    return null
  }
}

function bearerToken(req) {
  const header = req.headers.authorization || ""
  return header.startsWith("Bearer ") ? header.slice(7) : ""
}

// Sessão do backoffice ou token antigo de uploads/scripts.
function isAuthorized(req) {
  const token = bearerToken(req)
  if (!token) return false
  if (safeEqual(token, UPLOAD_TOKEN)) return true
  return verifySession(token) !== null
}

// Rate-limit simples do login por IP: 10 falhas em 5 minutos -> 429.
const loginFailures = new Map()

function loginBlocked(ip) {
  const entry = loginFailures.get(ip)
  if (!entry) return false
  if (Date.now() - entry.firstAt > 5 * 60 * 1000) {
    loginFailures.delete(ip)
    return false
  }
  return entry.count >= 10
}

function noteLoginFailure(ip) {
  const entry = loginFailures.get(ip)
  if (!entry || Date.now() - entry.firstAt > 5 * 60 * 1000) {
    loginFailures.set(ip, { count: 1, firstAt: Date.now() })
  } else {
    entry.count += 1
  }
}

// ----------------------------------------------------------------- http

function corsHeaders(req) {
  const origin = req.headers.origin
  const allowed =
    CORS_ORIGINS.includes("*") || (origin && CORS_ORIGINS.includes(origin)) ? origin || "*" : ""
  return allowed
    ? {
        "Access-Control-Allow-Origin": allowed,
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Authorization, Content-Type, X-File-Name",
        Vary: "Origin",
      }
    : {}
}

function sendJson(req, res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
    ...corsHeaders(req),
  })
  res.end(JSON.stringify(body))
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on("data", (chunk) => {
      size += chunk.length
      if (size > JSON_LIMIT) {
        reject(Object.assign(new Error("Pedido demasiado grande."), { status: 413 }))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on("end", () => {
      if (!chunks.length) return resolve({})
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")))
      } catch {
        reject(Object.assign(new Error("JSON inválido."), { status: 400 }))
      }
    })
    req.on("error", reject)
  })
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function handleLogin(req, res) {
  if (!ADMIN_USER || !ADMIN_PASSWORD) {
    return sendJson(req, res, 503, { error: "Login do backoffice não configurado no servidor." })
  }
  const ip = req.socket.remoteAddress || "desconhecido"
  if (loginBlocked(ip)) {
    return sendJson(req, res, 429, { error: "Demasiadas tentativas. Aguarde alguns minutos." })
  }
  const body = await readJsonBody(req)
  const username = typeof body.username === "string" ? body.username : ""
  const password = typeof body.password === "string" ? body.password : ""
  const ok = safeEqual(username, ADMIN_USER) & safeEqual(password, ADMIN_PASSWORD)
  if (!ok) {
    noteLoginFailure(ip)
    await sleep(400)
    return sendJson(req, res, 401, { error: "Utilizador ou palavra-passe incorretos." })
  }
  loginFailures.delete(ip)
  return sendJson(req, res, 200, {
    token: signSession(ADMIN_USER),
    user: ADMIN_USER,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
  })
}

async function handleApi(req, res, segments) {
  const route = segments.join("/")

  if (req.method === "POST" && route === "api/auth/login") return handleLogin(req, res)

  if (req.method === "GET" && route === "api/public/projects") {
    return sendJson(req, res, 200, {
      projects: data.projects.filter((project) => project.published !== false),
      legacyImported: data.legacyImported,
    })
  }
  if (req.method === "GET" && route === "api/public/profile") {
    return sendJson(req, res, 200, { profile: data.profile })
  }
  if (req.method === "GET" && route === "api/public/contact") {
    return sendJson(req, res, 200, { contact: data.contact })
  }

  // Daqui para baixo é tudo área de administração.
  if (!isAuthorized(req)) return sendJson(req, res, 401, { error: "Sessão inválida ou expirada." })

  if (req.method === "GET" && route === "api/auth/me") {
    const session = verifySession(bearerToken(req))
    return sendJson(req, res, 200, { user: session?.sub || ADMIN_USER || "admin" })
  }

  if (req.method === "GET" && route === "api/admin/projects") {
    return sendJson(req, res, 200, { projects: data.projects, legacyImported: data.legacyImported })
  }

  if (req.method === "POST" && route === "api/admin/projects/seed") {
    if (data.legacyImported) return sendJson(req, res, 200, { seeded: false, projects: data.projects })
    const body = await readJsonBody(req)
    const incoming = Array.isArray(body.projects) ? body.projects.slice(0, 100) : []
    const existingIds = new Set(data.projects.map((project) => project.id))
    for (const item of incoming) {
      const id = cleanId(item?.id)
      if (!id || existingIds.has(id)) continue
      const project = cleanProject(id, item)
      if (project) data.projects.push(project)
    }
    data.legacyImported = true
    await persist()
    return sendJson(req, res, 200, { seeded: true, projects: data.projects })
  }

  if (segments.length === 4 && segments[1] === "admin" && segments[2] === "projects") {
    const id = cleanId(segments[3])
    if (!id) return sendJson(req, res, 400, { error: "Identificador de projeto inválido." })
    if (req.method === "PUT") {
      const body = await readJsonBody(req)
      const existing = data.projects.find((project) => project.id === id)
      const project = cleanProject(id, { ...body, createdAt: body.createdAt || existing?.createdAt })
      if (!project) return sendJson(req, res, 400, { error: "Projeto inválido: falta o título." })
      data.projects = existing
        ? data.projects.map((item) => (item.id === id ? project : item))
        : [...data.projects, project]
      await persist()
      return sendJson(req, res, 200, { project })
    }
    if (req.method === "DELETE") {
      data.projects = data.projects.filter((project) => project.id !== id)
      await persist()
      return sendJson(req, res, 200, { ok: true })
    }
  }

  if (req.method === "PUT" && route === "api/admin/profile") {
    const profile = cleanProfile(await readJsonBody(req))
    if (!profile) return sendJson(req, res, 400, { error: "Perfil inválido." })
    data.profile = profile
    await persist()
    return sendJson(req, res, 200, { profile })
  }

  if (req.method === "PUT" && route === "api/admin/contact") {
    const contact = cleanContact(await readJsonBody(req))
    if (!contact) return sendJson(req, res, 400, { error: "Contactos inválidos." })
    data.contact = contact
    await persist()
    return sendJson(req, res, 200, { contact })
  }

  if (route === "api/admin/notes" && req.method === "GET") {
    const notes = [...data.notes].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    return sendJson(req, res, 200, { notes })
  }
  if (route === "api/admin/notes" && req.method === "POST") {
    const cleaned = cleanNote(await readJsonBody(req))
    if (!cleaned) return sendJson(req, res, 400, { error: "Nota vazia." })
    const now = new Date().toISOString()
    const note = { id: `nota-${Date.now().toString(36)}-${randomBytes(4).toString("hex")}`, ...cleaned, createdAt: now, updatedAt: now }
    data.notes.push(note)
    await persist()
    return sendJson(req, res, 201, { note })
  }
  if (segments.length === 4 && segments[1] === "admin" && segments[2] === "notes") {
    const id = cleanId(segments[3])
    if (!id) return sendJson(req, res, 400, { error: "Identificador de nota inválido." })
    if (req.method === "PUT") {
      const cleaned = cleanNote(await readJsonBody(req))
      if (!cleaned) return sendJson(req, res, 400, { error: "Nota vazia." })
      const existing = data.notes.find((note) => note.id === id)
      if (!existing) return sendJson(req, res, 404, { error: "Nota não encontrada." })
      const note = { ...existing, ...cleaned, updatedAt: new Date().toISOString() }
      data.notes = data.notes.map((item) => (item.id === id ? note : item))
      await persist()
      return sendJson(req, res, 200, { note })
    }
    if (req.method === "DELETE") {
      data.notes = data.notes.filter((note) => note.id !== id)
      await persist()
      return sendJson(req, res, 200, { ok: true })
    }
  }

  return sendJson(req, res, 404, { error: "Rota não encontrada." })
}

// -------------------------------------------------------------- ficheiros

function safeSegment(value) {
  const clean = String(value || "").replace(/[^a-zA-Z0-9._-]/g, "-").replace(/^\.+/, "")
  return clean && clean !== "." && clean !== ".." ? clean : null
}

function resolveInside(...segments) {
  const target = path.resolve(DATA_DIR, ...segments)
  return target === DATA_DIR || target.startsWith(DATA_DIR + path.sep) ? target : null
}

async function handleUpload(req, res, projectId, folder) {
  if (!isAuthorized(req)) return sendJson(req, res, 401, { error: "Não autorizado." })
  const limit = LIMITS[folder]
  if (!limit) return sendJson(req, res, 400, { error: "Pasta inválida." })

  const originalName = decodeURIComponent(req.headers["x-file-name"] || "ficheiro")
  const safeName = safeSegment(originalName)
  const safeProject = safeSegment(projectId)
  if (!safeName || !safeProject) return sendJson(req, res, 400, { error: "Nome inválido." })

  const contentType = req.headers["content-type"] || "application/octet-stream"
  if (folder === "images" && !contentType.startsWith("image/")) {
    return sendJson(req, res, 415, { error: "A pasta de imagens só aceita imagens." })
  }
  const declared = Number(req.headers["content-length"] || 0)
  if (declared >= limit) return sendJson(req, res, 413, { error: "Ficheiro demasiado grande." })

  const uniqueName = `${Date.now()}-${randomBytes(5).toString("hex")}-${safeName}`
  const relativePath = path.posix.join("projects", safeProject, folder, uniqueName)
  const destination = resolveInside("projects", safeProject, folder, uniqueName)
  if (!destination) return sendJson(req, res, 400, { error: "Caminho inválido." })

  await mkdir(path.dirname(destination), { recursive: true })
  const temporary = `${destination}.part-${randomBytes(4).toString("hex")}`

  let received = 0
  let tooLarge = false
  const output = createWriteStream(temporary)

  await new Promise((resolve, reject) => {
    req.on("data", (chunk) => {
      received += chunk.length
      if (received >= limit && !tooLarge) {
        tooLarge = true
        output.destroy()
        unlink(temporary).catch(() => {})
        sendJson(req, res, 413, { error: "Ficheiro demasiado grande." })
        req.destroy()
        resolve()
      }
    })
    req.pipe(output)
    output.on("finish", resolve)
    output.on("error", reject)
    req.on("error", reject)
  })
  if (tooLarge) return undefined

  await rename(temporary, destination)
  // Sem PUBLIC_BASE_URL, URL relativa: funciona same-origin pelo proxy do
  // Vite (ddns público, rede local e Tailscale) sem abrir outra porta.
  const url = PUBLIC_BASE_URL ? `${PUBLIC_BASE_URL}/files/${relativePath}` : `/files/${relativePath}`
  return sendJson(req, res, 201, {
    name: originalName,
    path: relativePath,
    url,
    size: received,
    contentType,
    provider: "pi",
  })
}

async function handleDownload(req, res, segments) {
  const target = resolveInside(...segments)
  if (!target) return sendJson(req, res, 400, { error: "Caminho inválido." })
  let info
  try {
    info = await stat(target)
  } catch {
    return sendJson(req, res, 404, { error: "Ficheiro não encontrado." })
  }
  if (!info.isFile()) return sendJson(req, res, 404, { error: "Ficheiro não encontrado." })

  const extension = path.extname(target).toLowerCase()
  const type = CONTENT_TYPES[extension] || "application/octet-stream"
  const download = new URL(req.url, "http://localhost").searchParams.has("download")
  res.writeHead(200, {
    "Content-Type": type,
    "Content-Length": info.size,
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
    ...(download
      ? { "Content-Disposition": `attachment; filename="${path.basename(target)}"` }
      : {}),
    ...corsHeaders(req),
  })
  if (req.method === "HEAD") return res.end()
  return createReadStream(target).pipe(res)
}

async function handleDelete(req, res, segments) {
  if (!isAuthorized(req)) return sendJson(req, res, 401, { error: "Não autorizado." })
  const target = resolveInside(...segments)
  if (!target) return sendJson(req, res, 400, { error: "Caminho inválido." })
  try {
    await unlink(target)
  } catch (error) {
    if (error.code !== "ENOENT") throw error
  }
  return sendJson(req, res, 200, { ok: true })
}

async function listFiles(directory, prefix = "") {
  const entries = await readdir(directory, { withFileTypes: true }).catch(() => [])
  const files = []
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name
    if (entry.isDirectory()) files.push(...(await listFiles(path.join(directory, entry.name), relative)))
    else if (!entry.name.includes(".part-")) {
      const info = await stat(path.join(directory, entry.name))
      files.push({ path: relative, size: info.size, modifiedAt: info.mtime.toISOString() })
    }
  }
  return files
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost")
    const segments = url.pathname.split("/").filter(Boolean).map(decodeURIComponent)

    if (req.method === "OPTIONS") {
      res.writeHead(204, corsHeaders(req))
      return res.end()
    }
    if (req.method === "GET" && url.pathname === "/health") {
      return sendJson(req, res, 200, { ok: true, service: "perfil-upload-api" })
    }
    if (segments[0] === "api") {
      return await handleApi(req, res, segments)
    }
    if (req.method === "POST" && segments[0] === "projects" && segments.length === 3) {
      return await handleUpload(req, res, segments[1], segments[2])
    }
    if ((req.method === "GET" || req.method === "HEAD") && segments[0] === "files") {
      return await handleDownload(req, res, segments.slice(1))
    }
    if (req.method === "DELETE" && segments[0] === "files") {
      return await handleDelete(req, res, segments.slice(1))
    }
    if (req.method === "GET" && url.pathname === "/list") {
      if (!isAuthorized(req)) return sendJson(req, res, 401, { error: "Não autorizado." })
      return sendJson(req, res, 200, { files: await listFiles(DATA_DIR) })
    }
    return sendJson(req, res, 404, { error: "Rota não encontrada." })
  } catch (error) {
    if (error.status) return sendJson(req, res, error.status, { error: error.message })
    console.error(error)
    if (!res.headersSent) return sendJson(req, res, 500, { error: "Erro interno." })
    return res.end()
  }
})

await mkdir(DATA_DIR, { recursive: true })
await loadData()
server.listen(PORT, HOST, () => {
  console.log(`perfil-upload-api a ouvir em http://${HOST}:${PORT} (dados: ${DATA_FILE}, ficheiros: ${DATA_DIR})`)
})
