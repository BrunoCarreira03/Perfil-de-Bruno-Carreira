# Portfólio de Bruno Sebastião Carreira - React

## Descrição

Portfólio profissional responsivo de Bruno Sebastião Carreira, Técnico de Eletrónica, Automação e Computadores, atualmente a estudar Tecnologias e Programação em Sistemas de Informação.

**Agora desenvolvido em React com Vite para melhor performance e experiência de desenvolvimento.**

## Funcionalidades

### Backoffice e conteúdo

- **Backoffice** disponível em `/backoffice`, com autenticação Firebase por email e palavra-passe
- **Projetos** com criação, edição, publicação, várias imagens e ficheiros de instalação
- **Contactos** editáveis e sincronizados com a página pública
- **Notas privadas** com operações de criação, edição e eliminação
- **Firestore e Firebase Storage** para persistência e upload dos conteúdos
- **Regras de segurança incluídas**: leitura pública apenas dos dados do portfólio; escrita limitada ao email de administração verificado
- Os cinco projetos já existentes no portfólio são importados para o Firestore no primeiro acesso autenticado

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
- **Firebase Authentication, Firestore e Storage** - Acesso do administrador, dados e ficheiros do portfólio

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
2. Crie um projeto Firebase e ative Email/Password em Authentication
3. Crie o utilizador administrador no Firebase e verifique o email; a aplicação não disponibiliza registo público
4. Ative Firestore Database e Firebase Storage
5. Preencha o ficheiro `.env` com as configurações da aplicação Firebase e `VITE_FIREBASE_ADMIN_EMAIL`
6. Confirme que o email administrador em `firestore.rules` e `storage.rules` corresponde a `VITE_FIREBASE_ADMIN_EMAIL`
7. Publique as regras com `firebase deploy --only firestore:rules,storage --project ID_DO_PROJETO`
8. Inicie o site com `npm run dev` e abra `http://localhost:3000/backoffice`

As configurações `VITE_FIREBASE_*` são incluídas no bundle do navegador; não coloque chaves de conta de serviço no frontend. A proteção dos dados é aplicada pelas regras do Firestore e Storage. Os projetos e os ficheiros de instalação são públicos para permitir a sua apresentação e download; as notas são privadas. O Storage permite imagens inferiores a 10 MB e ficheiros inferiores a 500 MB, sujeito aos limites e custos do plano Firebase.

O painel exige que o utilizador tenha o email configurado em `VITE_FIREBASE_ADMIN_EMAIL` e que esse endereço esteja verificado. O mesmo endereço deve constar nas duas regras Firebase. As regras continuam a permitir escrita apenas para esse endereço verificado, mesmo que alguém tente criar outra conta fora da aplicação. Publique as regras antes de disponibilizar o site.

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
