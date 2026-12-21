export const defaultProjects = [
  {
    id: "portfolio-cafe",
    title: "Criação de site para café",
    description:
      "Criação de um site responsivo para um café local, incluindo a exibição do menu, galeria de fotos e formulário de contacto.",
    images: [{ name: "cafe_site.jpeg", url: "/img/cafe_site.jpeg" }],
    installFiles: [],
    published: true,
  },
  {
    id: "portfolio-stands",
    title: "Criação de site para empresa de stands",
    description:
      "Criação de um site institucional para uma empresa de stands, incluindo a exibição dos produtos e serviços, galeria de fotos e formulário de contacto.",
    images: [{ name: "stand_site.jpg", url: "/img/stand_site.jpg" }],
    installFiles: [],
    published: true,
  },
  {
    id: "portfolio-alarme",
    title: "Aplicação de Alarme",
    description:
      "Aplicação de alarme com funcionalidades avançadas desenvolvida para dispositivos móveis.",
    images: [{ name: "alarme.jpg", url: "/img/alarme.jpg" }],
    installFiles: [
      {
        name: "app-debug.apk",
        url: "/projetos/app-debug.apk",
      },
    ],
    published: true,
  },
  {
    id: "portfolio-receitas",
    title: "Aplicação de Receitas",
    description:
      "Aplicação de receitas com funcionalidades completas desenvolvida para computador.",
    images: [{ name: "receitas.jpg", url: "/img/receitas.jpg" }],
    installFiles: [
      {
        name: "Aplicativo de Receitas.zip",
        url: "/projetos/Aplicativo%20de%20Receitas.zip",
      },
    ],
    published: true,
  },
  {
    id: "portfolio-tarefas",
    title: "APP de Tarefas Mobile em Flutter",
    description:
      "Aplicação móvel de gestão de tarefas desenvolvida em Flutter com interface moderna e intuitiva.",
    images: [],
    installFiles: [
      {
        name: "app-release.apk",
        url: "/projetos/app-release.apk",
      },
    ],
    published: true,
  },
]

export const defaultContact = {
  email: "brunocarreira2003@gmail.com",
  githubUrl: "https://github.com/BrunoCarreira03",
  phone: "",
  linkedinUrl: "",
}
