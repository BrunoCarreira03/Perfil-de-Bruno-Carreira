#!/usr/bin/env node
// API de uploads do portfólio para correr no Raspberry Pi «server».
// Sem dependências (só biblioteca padrão do Node) e com streaming,
// para funcionar bem num Pi com 1 GB de RAM.
//
// Variáveis de ambiente:
//   PORT            porta HTTP (predefinição 8080)
//   HOST            interface (predefinição 0.0.0.0)
//   DATA_DIR        pasta dos ficheiros (predefinição ./data/uploads)
//   UPLOAD_TOKEN    token secreto obrigatório para escrever/apagar
//   CORS_ORIGINS    origens permitidas separadas por vírgula (predefinição *)
//   PUBLIC_BASE_URL base pública para construir URLs (opcional)
//
// Endpoints:
//   GET    /health
//   POST   /projects/:projectId/:folder   corpo = ficheiro (raw), header X-File-Name
//   GET    /files/projects/:projectId/:folder/:fileName
//   DELETE /files/projects/:projectId/:folder/:fileName   (token)
//   GET    /list                          (token)

import { createServer } from "node:http"
import { createReadStream, createWriteStream } from "node:fs"
import { mkdir, readdir, rename, stat, unlink } from "node:fs/promises"
import { timingSafeEqual, randomBytes } from "node:crypto"
import path from "node:path"
import { fileURLToPath } from "node:url"

const PORT = Number(process.env.PORT || 8080)
const HOST = process.env.HOST || "0.0.0.0"
const DATA_DIR = path.resolve(
  process.env.DATA_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), "data", "uploads"),
)
const UPLOAD_TOKEN = process.env.UPLOAD_TOKEN || ""
const CORS_ORIGINS = (process.env.CORS_ORIGINS || "*").split(",").map((o) => o.trim())
const PUBLIC_BASE_URL = (process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "")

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

function corsHeaders(req) {
  const origin = req.headers.origin
  const allowed =
    CORS_ORIGINS.includes("*") || (origin && CORS_ORIGINS.includes(origin)) ? origin || "*" : ""
  return allowed
    ? {
        "Access-Control-Allow-Origin": allowed,
        "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Authorization, Content-Type, X-File-Name",
        Vary: "Origin",
      }
    : {}
}

function sendJson(req, res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    ...corsHeaders(req),
  })
  res.end(JSON.stringify(body))
}

function isAuthorized(req) {
  const header = req.headers.authorization || ""
  const token = header.startsWith("Bearer ") ? header.slice(7) : ""
  if (!token || token.length !== UPLOAD_TOKEN.length) return false
  return timingSafeEqual(Buffer.from(token), Buffer.from(UPLOAD_TOKEN))
}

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
  const base = PUBLIC_BASE_URL || `http://${req.headers.host || `localhost:${PORT}`}`
  return sendJson(req, res, 201, {
    name: originalName,
    path: relativePath,
    url: `${base}/files/${relativePath}`,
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
    console.error(error)
    if (!res.headersSent) return sendJson(req, res, 500, { error: "Erro interno." })
    return res.end()
  }
})

await mkdir(DATA_DIR, { recursive: true })
server.listen(PORT, HOST, () => {
  console.log(`perfil-upload-api a ouvir em http://${HOST}:${PORT} (dados: ${DATA_DIR})`)
})
