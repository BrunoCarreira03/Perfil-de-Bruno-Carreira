# AGENTS.md - Guia para Agentes de IA

Este documento define como os agentes de IA devem interagir com o repositório **Perfil-de-Bruno-Carreira**.

---

## 📋 Visão Geral do Projeto

**Portfólio profissional de Bruno Sebastião Carreira** - React + Vite

- **Stack**: React 19, Vite 6, CSS3 moderno
- **Deploy**: GitHub Pages / Netlify / Vercel
- **Formulário**: PHP (backend separado para envio de emails)

---

## 🎯 Regras para Agentes

### ✅ FAZER

| Ação | Detalhes |
|------|----------|
| **Ler arquivos** | Use `view` para examinar código antes de editar |
| **Editar com precisão** | Faça mudanças cirúrgicas, preservando estilo existente |
| **Testar build** | Execute `npm run build` após mudanças significativas |
| **Verificar lint** | Use `npm run lint` se configurado |
| **Respeitar componentes** | Mantenha estrutura: `src/components/`, `src/hooks/`, `src/utils/` |
| **Preservar acessibilidade** | Mantenha ARIA, contraste, navegação por teclado |
| **Manter responsividade** | Teste breakpoints: 1024px, 768px, 480px |

### ❌ NÃO FAZER

| Ação | Motivo |
|------|--------|
| Remover `node_modules` do `.gitignore` | Já está ignorado corretamente |
| Commitar arquivos de build (`dist/`) | Gerado em CI/CD |
| Alterar `package-lock.json` manualmente | Use `npm install` |
| Quebrar validação do formulário | Crítico para UX |
| Remover lazy loading de imagens | Performance |
| Alterar meta tags SEO sem motivo | Afeta indexação |

---

## 🏗️ Estrutura de Arquivos Importantes

```
src/
├── App.jsx                 # Componente raiz
├── main.jsx                # Entry point
├── components/
│   ├── Header.jsx          # Navegação + menu mobile
│   ├── About.jsx           # Sobre mim
│   ├── Portfolio.jsx       # Projetos com downloads
│   ├── Contact.jsx         # Formulário validado
│   └── Notes.jsx           # Bloco de notas (localStorage)
├── hooks/
│   ├── useFormValidation.js
│   ├── useLocalStorage.js
│   ├── useScrollAnimations.js
│   └── useSmoothScrolling.js
├── utils/
│   └── helpers.js
└── styles/
    └── index.css           # Estilos globais
```

---

## 🔧 Comandos Úteis

```bash
# Desenvolvimento
npm run dev          # Inicia servidor Vite (porta 5173)

# Build de produção
npm run build        # Gera pasta dist/

# Preview do build
npm run preview      # Serve dist/ localmente

# Git
git status           # Ver mudanças
git add -A           # Stage all
git commit -m "msg"  # Commit
git push             # Push para origin/main
```

---

## 🐛 Problemas Conhecidos

| Problema | Solução |
|----------|---------|
| `index.lock` existe | `Remove-Item -Force .git\index.lock` |
| Line endings LF/CRLF | Configurado no `.gitattributes` |
| Remote `origin/main` não existe | `git fetch origin` |

---

## 📝 Padrões de Código

### Componentes React
```jsx
// Use arrow functions + export default
const ComponentName = ({ prop1, prop2 }) => {
  return (
    <section className="component-name" aria-labelledby="title">
      <h2 id="title">Título</h2>
    </section>
  );
};

export default ComponentName;
```

### Hooks Customizados
```js
// Prefixo "use" + PascalCase
export const useCustomHook = (initialValue) => {
  const [value, setValue] = useState(initialValue);
  // lógica...
  return { value, setValue };
};
```

### CSS
- Use **CSS Custom Properties** (variáveis) definidas em `:root`
- **Mobile-first** com media queries ascendentes
- **BEM-like** naming: `.component__element--modifier`

---

## 🚀 Deploy

1. **Build**: `npm run build` → gera `dist/`
2. **Deploy**: Push para `main` → GitHub Actions / Netlify / Vercel faz deploy automático
3. **Formulário PHP**: Requer servidor com PHP (não funciona em static hosting)

---

## 🔗 Links Úteis

- **Repo**: https://github.com/BrunoCarreira03/Perfil-de-Bruno-Carreira
- **Issues**: https://github.com/BrunoCarreira03/Perfil-de-Bruno-Carreira/issues
- **Vite Docs**: https://vitejs.dev/
- **React Docs**: https://react.dev/

---

## 📌 Checklist para PRs

- [ ] `npm run build` passa sem erros
- [ ] Componentes testados em mobile (Chrome DevTools)
- [ ] Formulário de contacto validado
- [ ] Imagens com `alt` descritivo
- [ ] Sem console.errors no browser
- [ ] Acessibilidade: tab navigation, ARIA labels
- [ ] Performance: lazy loading, sem bundle desnecessário

---

*Última atualização: 2024 - Mantido por Bruno Sebastião Carreira*