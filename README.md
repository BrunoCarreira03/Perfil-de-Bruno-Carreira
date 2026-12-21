# Portfólio de Bruno Sebastião Carreira - React

## Descrição

Portfólio profissional responsivo de Bruno Sebastião Carreira, Técnico de Eletrónica, Automação e Computadores, atualmente a estudar Tecnologias e Programação em Sistemas de Informação.

**Agora desenvolvido em React com Vite para melhor performance e experiência de desenvolvimento.**

## Funcionalidades

### Backoffice e conteúdo

- **Backoffice** disponível em `/backoffice`, com utilizador e palavra-passe validados no servidor do Raspberry Pi (`ADMIN_USER`/`ADMIN_PASSWORD` no ficheiro env do Pi, fora do Git)
- **Projetos** com criação, edição, publicação, várias imagens e ficheiros de instalação
- **Perfil e contactos** editáveis e sincronizados com a página pública
- **Notas privadas** com operações de criação, edição e eliminação
- **Dados e ficheiros no Raspberry Pi**: JSON em `~/dados/perfil/dados.json` e uploads em `~/dados/perfil/uploads`, servidos pela API em `server/upload-api.mjs`
- **Leitura pública** apenas de projetos publicados, perfil e contactos; rascunhos e notas exigem sessão de administração
- Os cinco projetos já existentes no portfólio são importados para o servidor no primeiro acesso autenticado

### 🎨 Design e Interface

- **Design moderno e responsivo** com gradientes e animações suaves
- **Navegação sticky** que permanece visível durante o scroll
- **Menu hamburger** para dispositivos móveis
- **Animações de entrada** para elementos quando entram no viewport
- **Lazy loading** para otimização de performance das imagens

### 📱 Responsividade

- **Layout adaptativo** para desktop, tablet e mobile
- **Breakpoints otimizados**:
  - Desktop: > 1024px
  - Tablet: 768px - 1024px
  - Mobile: < 768px
  - Mobile pequeno: < 480px

### 📧 Formulário de Contacto

- **Validação em tempo real** dos campos
- **Feedback visual** para erros e sucesso
- **Campos obrigatórios** claramente marcados
- **Validação de email** com regex
- **Mensagens de erro** em português
- **Estado de loading** durante o envio

### 📝 Bloco de Notas

- **Sistema de notas** persistente com localStorage
- **Interface intuitiva** para criar, editar e eliminar notas
- **Confirmação** antes de eliminar notas
- **Design moderno** com cards flutuantes

### ♿ Acessibilidade

- **Atributos ARIA** para leitores de ecrã
- **Navegação por teclado** otimizada
- **Contraste adequado** para legibilidade
- **Textos alternativos** em todas as imagens
- **Foco visível** em elementos interativos

### 🚀 Performance

- **Smooth scrolling** nativo do CSS
- **Otimização de imagens** com lazy loading
- **Debounce** em eventos de redimensionamento
- **CSS otimizado** com seletores eficientes
- **JavaScript modular** e bem estruturado

### 🔍 SEO

- **Meta tags** completas para motores de busca
- **Open Graph** para redes sociais
- **Twitter Cards** para partilha no Twitter
- **Estrutura semântica** HTML5
- **URLs amigáveis** para navegação interna

## Estrutura do Projeto

```
Perfil-de-Bruno-Carreira/
├── index.html              # Página principal
├── style.css               # Estilos CSS
├── main.js                 # JavaScript principal
├── enviar-mensagem.php     # Script PHP para envio de emails
├── README.md               # Documentação
├── img/                    # Imagens do projeto
│   ├── Bruno_Carreira.jpg  # Foto de perfil
│   ├── cafe_site.jpeg      # Projeto café
│   ├── stand_site.jpg      # Projeto stands
│   ├── alarme.jpg          # Projeto alarme
│   ├── receitas.jpg        # Projeto receitas
│   └── global.ico          # Favicon
└── projetos/               # Ficheiros para download
    ├── app-debug.apk       # App alarme
    ├── app-release.apk     # App tarefas
    └── Aplicativo de Receitas.zip
```

## Tecnologias Utilizadas

### Frontend

- **HTML5** - Estrutura semântica
- **CSS3** - Estilos modernos com Flexbox e Grid
- **JavaScript ES6+** - Funcionalidades interativas
- **React 19 e Vite 6** - Interface e build
- **shadcn/ui** - Componentes locais reutilizáveis sobre Radix UI e Tailwind CSS
- **Google Fonts** - Tipografia Roboto

### Backend

- **PHP** - Processamento do formulário de contacto
- **API Node no Raspberry Pi** (`server/upload-api.mjs`) - Autenticação do backoffice, dados em JSON e ficheiros do portfólio

### Funcionalidades Modernas

- **CSS Grid** e **Flexbox** para layouts
- **Intersection Observer API** para lazy loading e animações
- **Local Storage** para persistência de dados
- **Media Queries** para responsividade
- **CSS Custom Properties** para temas

## Instalação e Utilização

### Requisitos

- Servidor web (Apache, Nginx, etc.)
- PHP 7.0+ (para formulário de contacto)
- Navegador moderno com suporte a ES6

### Configuração Local

1. Instale as dependências com `npm install`
2. Arranque a API do Pi localmente (noutro terminal):

   ```bash
   UPLOAD_TOKEN=token-local ADMIN_USER=admin ADMIN_PASSWORD=admin \
     DATA_FILE=/tmp/perfil-dados.json DATA_DIR=/tmp/perfil-uploads \
     node server/upload-api.mjs
   ```

3. Inicie o site com `npm run dev` e abra `http://localhost:3000/backoffice`
   (o Vite faz proxy de `/api`, `/files` e `/projects` para a API na porta 8080)

Em produção o site e a API correm no Raspberry Pi; ver
`docs/servidor-raspberry-pi.md` para serviços systemd, variáveis de
ambiente, backups e como mudar o utilizador/palavra-passe do backoffice.
Sem dados guardados no servidor, a página pública mostra os projetos,
perfil e contactos predefinidos do código.

### Configuração do Formulário

Para ativar o envio de emails:

1. Configure o servidor SMTP no `enviar-mensagem.php`
2. Ajuste as configurações de email conforme necessário
3. Teste o formulário de contacto

## Melhorias Implementadas

### Versão Atual (2024)

- ✅ Navegação suave entre secções
- ✅ Formulário com validação completa
- ✅ Design responsivo melhorado
- ✅ Menu móvel funcional
- ✅ Lazy loading de imagens
- ✅ Animações de entrada
- ✅ SEO otimizado
- ✅ Acessibilidade melhorada
- ✅ Performance otimizada

### Funcionalidades Principais

1. **Navegação Intuitiva** - Menu sticky com scroll suave
2. **Portfólio Interativo** - Cards com hover effects e downloads
3. **Contacto Profissional** - Formulário validado e informações
4. **Notas Pessoais** - Sistema de notas com localStorage
5. **Experiência Mobile** - Interface otimizada para todos os dispositivos

## Contacto

- **Email**: [brunocarreira2003@gmail.com](mailto:brunocarreira2003@gmail.com)
- **GitHub**: [github.com/BrunoCarreira03](https://github.com/BrunoCarreira03)

## Licença

Este projeto é de uso pessoal e profissional de Bruno Sebastião Carreira.

---

**Desenvolvido com ❤️ por Bruno Sebastião Carreira**
