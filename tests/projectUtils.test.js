import assert from "node:assert/strict"
import test from "node:test"
import {
  filterProjects,
  formatBytes,
  normalizeText,
  projectMatchesSearch,
  safeUrl,
  sortProjectsByTitle,
} from "../src/lib/projectUtils.js"

test("formatBytes formata tamanhos legíveis", () => {
  assert.equal(formatBytes(512), "512 B")
  assert.equal(formatBytes(1536), "1,5 KB")
  assert.equal(formatBytes(10 * 1024 * 1024), "10,0 MB")
  assert.equal(formatBytes(undefined), "")
})

test("normalizeText remove acentos e maiúsculas", () => {
  assert.equal(normalizeText("  Aplicação ÇÃo "), "aplicacao cao")
})

test("pesquisa ignora acentos e exige todas as palavras", () => {
  const project = { title: "Aplicação de Receitas", description: "Gestão de refeições" }
  assert.equal(projectMatchesSearch(project, "aplicacao receitas"), true)
  assert.equal(projectMatchesSearch(project, "aplicacao alarmes"), false)
  assert.equal(projectMatchesSearch(project, ""), true)
})

test("filterProjects filtra por download, site e estado", () => {
  const projects = [
    { title: "A", installFiles: [{ name: "a.apk" }], published: true },
    { title: "B", websiteUrl: "https://exemplo.pt", published: false },
    { title: "C", published: true },
  ]
  assert.deepEqual(filterProjects(projects, { filter: "download" }).map((p) => p.title), ["A"])
  assert.deepEqual(filterProjects(projects, { filter: "website" }).map((p) => p.title), ["B"])
  assert.deepEqual(filterProjects(projects, { filter: "draft" }).map((p) => p.title), ["B"])
  assert.equal(filterProjects(projects).length, 3)
})

test("safeUrl só aceita http(s) e caminhos relativos", () => {
  assert.equal(safeUrl("https://exemplo.pt/app"), "https://exemplo.pt/app")
  assert.equal(safeUrl("http://192.168.1.88:8080/ficheiro.apk"), "http://192.168.1.88:8080/ficheiro.apk")
  assert.equal(safeUrl("/downloads/app.apk"), "/downloads/app.apk")
  assert.equal(safeUrl("javascript:alert(1)"), "")
  assert.equal(safeUrl("data:text/html,<script>1</script>"), "")
  assert.equal(safeUrl("//evil.example/app"), "")
  assert.equal(safeUrl(""), "")
  assert.equal(safeUrl(undefined), "")
})

test("sortProjectsByTitle ordena sem mutar o original", () => {
  const projects = [{ title: "Zebra" }, { title: "Árvore" }]
  assert.deepEqual(sortProjectsByTitle(projects).map((p) => p.title), ["Árvore", "Zebra"])
  assert.equal(projects[0].title, "Zebra")
})
