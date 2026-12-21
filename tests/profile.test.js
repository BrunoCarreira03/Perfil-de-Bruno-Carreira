import assert from "node:assert/strict"
import test from "node:test"
import { defaultProfile, mergeProfile, profileToSave } from "../src/lib/profile.js"

test("sem documento guardado usa o perfil predefinido completo", () => {
  for (const saved of [null, undefined, {}, "lixo", 42]) {
    const profile = mergeProfile(saved)
    assert.equal(profile.name, defaultProfile.name)
    assert.equal(profile.role, defaultProfile.role)
    assert.equal(profile.bio, defaultProfile.bio)
    assert.equal(profile.avatarUrl, "/img/img.jpg")
    assert.deepEqual(profile.highlights, defaultProfile.highlights)
  }
})

test("campos vazios ou inválidos caem para os valores predefinidos", () => {
  const profile = mergeProfile({
    name: "   ",
    role: null,
    bio: "",
    highlights: [],
    avatarUrl: "javascript:alert(1)",
    githubUrl: "não é url",
  })
  assert.equal(profile.name, defaultProfile.name)
  assert.equal(profile.role, defaultProfile.role)
  assert.equal(profile.bio, defaultProfile.bio)
  assert.deepEqual(profile.highlights, defaultProfile.highlights)
  assert.equal(profile.avatarUrl, defaultProfile.avatarUrl)
  assert.equal(profile.githubUrl, defaultProfile.githubUrl)
})

test("valores guardados substituem os predefinidos", () => {
  const profile = mergeProfile({
    name: " Bruno C. ",
    role: "Programador",
    bio: "Nova descrição.",
    highlights: ["Web", "  ", "Automação"],
    avatar: { name: "foto.png", path: "projects/perfil/images/foto.png", url: "http://100.101.55.54:8080/files/x.png", size: 123, provider: "pi" },
    linkedinUrl: "https://www.linkedin.com/in/exemplo",
  })
  assert.equal(profile.name, "Bruno C.")
  assert.equal(profile.role, "Programador")
  assert.equal(profile.bio, "Nova descrição.")
  assert.deepEqual(profile.highlights, ["Web", "Automação"])
  assert.equal(profile.avatarUrl, "http://100.101.55.54:8080/files/x.png")
  assert.equal(profile.linkedinUrl, "https://www.linkedin.com/in/exemplo")
})

test("destaques aceitam texto com uma linha por item", () => {
  const profile = mergeProfile({ highlights: "Web\n\nEletrónica\n" })
  assert.deepEqual(profile.highlights, ["Web", "Eletrónica"])
})

test("profileToSave normaliza antes de guardar", () => {
  const saved = profileToSave(
    { name: " Bruno ", role: "", bio: "Bio", highlights: "Web", githubUrl: "", linkedinUrl: "" },
    null,
  )
  assert.equal(saved.name, "Bruno")
  assert.equal(saved.role, defaultProfile.role)
  assert.deepEqual(saved.highlights, ["Web"])
  assert.equal(saved.avatar, null)
  assert.equal(saved.avatarUrl, defaultProfile.avatarUrl)
})
