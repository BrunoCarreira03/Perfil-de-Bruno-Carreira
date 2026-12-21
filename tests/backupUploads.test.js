import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { mkdir, mkdtemp, readdir, rm, utimes, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import test from "node:test"
import { promisify } from "node:util"

const execFileAsync = promisify(execFile)
const SCRIPT = path.resolve(import.meta.dirname, "..", "server", "backup-uploads.sh")
const SKIP = process.platform === "win32" ? "script de shell (Linux/Pi)" : false

async function runBackup(env) {
  return execFileAsync("sh", [SCRIPT], { env: { ...process.env, ...env } })
}

async function makeDirs(t) {
  const base = await mkdtemp(path.join(tmpdir(), "perfil-backup-"))
  t.after(() => rm(base, { recursive: true, force: true }))
  const uploadsDir = path.join(base, "uploads")
  const backupDir = path.join(base, "backups")
  await mkdir(path.join(uploadsDir, "projects", "teste", "images"), { recursive: true })
  await writeFile(path.join(uploadsDir, "projects", "teste", "images", "foto.png"), "png-falso")
  return { base, uploadsDir, backupDir }
}

test("backup cria arquivo datado com checksum válido e o conteúdo dos uploads", { skip: SKIP }, async (t) => {
  const { uploadsDir, backupDir } = await makeDirs(t)
  const { stdout } = await runBackup({ UPLOADS_DIR: uploadsDir, BACKUP_DIR: backupDir })

  const files = await readdir(backupDir)
  const archive = files.find((name) => /^uploads-\d{8}-\d{6}.*\.tar\.gz$/.test(name))
  assert.ok(archive, `arquivo de backup em falta; ficheiros: ${files.join(", ")}`)
  assert.ok(stdout.includes(archive))
  assert.ok(files.includes(`${archive}.sha256`))

  const { stdout: listing } = await execFileAsync("tar", ["-tzf", path.join(backupDir, archive)])
  assert.match(listing, /uploads\/projects\/teste\/images\/foto\.png/)

  // O checksum tem de validar (deteta corrupção do arquivo).
  await execFileAsync("sha256sum", ["-c", `${archive}.sha256`], { cwd: backupDir })
})

test("backup mantém apenas os BACKUP_KEEP mais recentes", { skip: SKIP }, async (t) => {
  const { uploadsDir, backupDir } = await makeDirs(t)
  await mkdir(backupDir, { recursive: true })
  const oldNames = ["uploads-20260101-000000.tar.gz", "uploads-20260102-000000.tar.gz", "uploads-20260103-000000.tar.gz"]
  for (const [index, name] of oldNames.entries()) {
    await writeFile(path.join(backupDir, name), "antigo")
    await writeFile(path.join(backupDir, `${name}.sha256`), "antigo")
    const when = new Date(Date.now() - (oldNames.length - index) * 24 * 60 * 60 * 1000)
    await utimes(path.join(backupDir, name), when, when)
  }

  await runBackup({ UPLOADS_DIR: uploadsDir, BACKUP_DIR: backupDir, BACKUP_KEEP: "2" })

  const archives = (await readdir(backupDir)).filter((name) => name.endsWith(".tar.gz")).sort()
  assert.equal(archives.length, 2)
  assert.ok(!archives.includes(oldNames[0]), "o backup mais antigo devia ter sido apagado")
  assert.ok(!archives.includes(oldNames[1]), "o segundo mais antigo devia ter sido apagado")
  const leftovers = (await readdir(backupDir)).filter((name) => name.startsWith(oldNames[0]))
  assert.deepEqual(leftovers, [], "o checksum do backup apagado também deve sair")
})

test("backup falha com erro claro se a pasta de uploads não existir", { skip: SKIP }, async (t) => {
  const { base, backupDir } = await makeDirs(t)
  await assert.rejects(
    runBackup({ UPLOADS_DIR: path.join(base, "nao-existe"), BACKUP_DIR: backupDir }),
    (error) => {
      assert.match(error.stderr, /pasta de uploads não encontrada/)
      return true
    },
  )
})
