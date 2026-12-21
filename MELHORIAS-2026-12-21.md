# Melhorias de 21/12/2026 — trabalho noturno autorizado pelo Bruno

Branch: `muse/melhorias-2026-12-21` (push feito para o GitHub através do
Raspberry Pi; **sem merge para main** — aguarda aprovação do Bruno).
PR pode ser aberto em:
https://github.com/BrunoCarreira03/Perfil-de-Bruno-Carreira/pull/new/muse/melhorias-2026-12-21

## O que mudou e porquê

1. **Armazenamento no Raspberry Pi (pedido do Bruno)** — `server/upload-api.mjs`
   - API Node sem dependências, streaming (não carrega ficheiros para RAM),
     adequada ao Pi de 1 GB. Limites iguais aos atuais: imagens < 10 MB
     (só `image/*`), instaladores < 500 MB. Nomes únicos/seguros, proteção
     contra path traversal, CORS configurável, cache longa nos downloads.
   - Escrita/eliminação com token secreto (`UPLOAD_TOKEN`, comparação em
     tempo constante). Leitura pública, como no Firebase Storage atual.
   - Frontend configurável: com `VITE_UPLOAD_API_URL` definida, o backoffice
     usa o Pi; sem ela, mantém Firebase Storage. Contrato de dados intacto
     (`images[]`/`installFiles[]` com name/path/url/size/contentType/provider).
   - **Instalado e testado no Pi**: serviço systemd de utilizador
     `perfil-uploads` na porta 8080, dados em `~/dados/perfil/uploads`,
     token em `~/dados/perfil/upload-api.env` (600). Teste real de
     upload/download/eliminação passou e foi limpo; sem token → 401.
   - Documentação completa em `docs/servidor-raspberry-pi.md`.

2. **Backoffice (ProjectsManager)**
   - Progresso de upload em percentagem (Firebase resumable e Pi via XHR).
   - Drag-and-drop de imagens/instaladores, pré-visualização das imagens
     pendentes, tamanhos de ficheiros, contador de caracteres da descrição.
   - Pesquisa (sem acentos) e filtro Todos/Publicados/Rascunhos na lista.
   - Campo do token do Pi (só em `sessionStorage`) quando o modo Pi está ativo.
   - Mensagens de erro específicas para token em falta/errado/servidor inacessível.

3. **Portfólio público**
   - Pesquisa + filtros (Todos/Com download/Com site), contador
     «visíveis de total», estado «A atualizar projetos...», estado vazio de
     pesquisa, tamanho junto a cada download, `decoding="async"` nas imagens.

4. **Correções de erros reais**
   - Formulário de contacto fingia enviar (setTimeout + sucesso). Agora abre
     o cliente de email do visitante com a mensagem preparada e diz isso.
   - Link GitHub antigo `aluno24257` → `BrunoCarreira03` (site, README, JSON-LD).

5. **SEO/acessibilidade**
   - Meta description, Open Graph, Twitter card, theme-color, JSON-LD Person.
   - Skip-link «Saltar para os projetos», `prefers-reduced-motion`.

6. **Performance/build**
   - Sem sourcemaps em produção (dist muito mais leve).
   - Code-splitting: `react`, `firebase` (app) e `firebase-admin`
     (auth/firestore/storage, só carrega no backoffice ou quando o Firebase
     está configurado). A página pública deixou de pré-carregar ~730 kB de
     Firebase admin.
   - `vite preview` fixo na porta 5173/host; dev sem `open: true` (headless/Pi).

7. **Testes e utilitários**
   - `src/lib/projectUtils.js` (formatBytes, pesquisa sem acentos, filtros,
     ordenação) com testes `node --test` — `npm test` deixou de ser um erro.
   - Testes da API de uploads (auth, upload, download, lista, eliminação,
     traversal, tipo recusado). **7/7 testes passam.**

8. **Configuração**
   - `.env.example` novo (com exceção no `.gitignore`) incluindo
     `VITE_UPLOAD_API_URL` comentada.

## Ficheiros tocados

`index.html`, `vite.config.js`, `.gitignore`, `.env.example`, `package.json`,
`README.md`, `server/upload-api.mjs`, `docs/servidor-raspberry-pi.md`,
`src/App.jsx`, `src/components/Portfolio.jsx`, `src/components/Contact.jsx`,
`src/components/admin/ProjectsManager.jsx`, `src/data/defaultProjects.js`,
`src/lib/projectUtils.js`, `src/lib/uploadConfig.js`, `src/lib/adminService.js`,
`src/styles/site.css`, `src/styles/admin.css`, `tests/*.test.js`.

## Como testar

```bash
npm test                 # 7 testes
npm run build            # deve passar (aviso de chunk firebase-admin é esperado)
npm run preview          # http://localhost:5173 e /admin
```

No Pi: `curl http://100.101.55.54:8080/health` e, depois de pôr
`VITE_UPLOAD_API_URL=http://100.101.55.54:8080` no `.env` do site e
reconstruir, guardar um projeto no backoffice introduzindo o token que está
em `~/dados/perfil/upload-api.env` no Pi.

## Ficou por fazer / depende do Bruno ou do agente principal

- **Merge da branch** para main e deploy — decisão do Bruno.
- **Firestore + regras + .env** no Pi — frente do agente principal (consola
  Firebase). Sem Firestore criado, o backoffice ainda não guarda projetos.
- **Reconstruir o site no Pi** com `VITE_UPLOAD_API_URL` depois do merge/.env
  (evitei builds pesados no Pi durante a noite; há outro build a decorrer).
- **node_modules commitado** no repo (2.200+ ficheiros, binários Windows que
  partem o `vite` em Linux): não removi para não criar um commit gigante sem
  decisão; recomendado `git rm -r --cached node_modules` num PR próprio.
- O Pi reiniciou algumas vezes durante a noite (uptime curto às 01:04–01:06)
  e o `sudo` passou a pedir password — vale a pena verificar alimentação/
  cartão SD. Os serviços voltaram sozinhos (linger ativo).
- Backups de `~/dados/perfil/uploads`: ainda não há rotina; ver documento.

## Ideias futuras priorizadas

1. Backup automático dos uploads do Pi (rsync agendado para o PC/disco).
2. Remover `node_modules` do Git e adicionar CI (build+testes) no GitHub Actions.
3. Domínio próprio + HTTPS (Cloudflare Tunnel) se o portfólio for para
   visitantes fora da rede — decisão do Bruno, expõe o Pi.
4. Ordenação manual de projetos no backoffice (campo `order`) e categorias/tags
   com filtro público por tag.
5. Lightbox nas imagens do portfólio e página de detalhe por projeto.
6. Estatísticas simples de downloads (contador na API do Pi).
7. PWA/offline básico e favicon/manifest completos.
8. Verificação de links/ficheiros órfãos no backoffice (comparar Firestore
   com `/list` da API).
