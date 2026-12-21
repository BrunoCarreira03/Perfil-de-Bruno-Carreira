# Servidor no Raspberry Pi «server»

O site, os dados e os ficheiros do portfólio vivem no Raspberry Pi.
A API em `server/upload-api.mjs` (Node, sem dependências, streaming nos
uploads — adequada a 1 GB de RAM) é a fonte de verdade:

- **Autenticação do backoffice**: utilizador/palavra-passe estáticos
  validados no servidor (`ADMIN_USER`/`ADMIN_PASSWORD` no env do Pi).
  O login devolve um token de sessão assinado (HMAC, ~12 h) que o
  browser guarda em `sessionStorage`. Tentativas falhadas têm atraso e
  limite por IP (10 falhas em 5 minutos → 429).
- **Dados**: `~/dados/perfil/dados.json` (projetos, perfil, contactos,
  notas privadas, marcador de importação legada), escrita atómica com
  cópia `.bak`, permissões 600.
- **Ficheiros**: imagens (< 10 MB, só `image/*`) e instaladores
  (< 500 MB) em `~/dados/perfil/uploads`, em streaming.

## Arquitetura

```
Visitante / Bruno (internet, rede local ou Tailscale)
  │  http://brunocarreira.ddns.net:5173/  e  /backoffice
  ▼
Vite preview no Pi (serviço perfil-bruno, porta 5173)
  │  proxy same-origin: /api, /files, /projects
  ▼
API do perfil no Pi (serviço perfil-uploads, porta 8080)
  ├── ~/dados/perfil/dados.json      (dados)
  └── ~/dados/perfil/uploads/...     (ficheiros)
```

- Leitura pública: só projetos **publicados**, perfil e contactos
  (`GET /api/public/...`). Rascunhos e notas nunca são públicos.
- Escrita e leitura de administração exigem o token de sessão
  (`Authorization: Bearer ...`); o `UPLOAD_TOKEN` antigo continua a ser
  aceite para scripts/backups.
- As URLs de ficheiros guardadas são relativas (`/files/...`), por isso
  funcionam pelo domínio público, na rede local e por Tailscale sem
  abrir outra porta no router. `PUBLIC_BASE_URL` só é preciso se a API
  for servida noutro domínio.
- Sem dados guardados (ou com a API inacessível) a página pública
  mostra os valores predefinidos do código; os cinco projetos legados
  são importados no primeiro acesso ao backoffice.
- CORS configurável com `CORS_ORIGINS` (lista separada por vírgulas);
  same-origin não precisa de CORS.

## Mudar o utilizador/palavra-passe do backoffice

As credenciais vivem **só** no Pi, em `~/dados/perfil/upload-api.env`
(permissões 600, fora do Git). Para mudar:

```bash
nano ~/dados/perfil/upload-api.env   # editar ADMIN_USER / ADMIN_PASSWORD
systemctl --user restart perfil-uploads
```

> ⚠️ O backoffice está acessível pela internet. Credenciais fracas ou
> óbvias (ex.: `admin`/`admin`) deixam qualquer pessoa alterar o
> portfólio e ler as notas. Usar uma palavra-passe forte.

## Instalar no Pi

```bash
mkdir -p ~/dados/perfil/uploads
openssl rand -hex 32   # gerar o UPLOAD_TOKEN e guardar em local seguro
```

Serviço systemd de utilizador (`~/.config/systemd/user/perfil-uploads.service`,
sem precisar de sudo; requer `loginctl enable-linger user` para arrancar
no boot):

```ini
[Unit]
Description=API do portfólio (Raspberry Pi)
After=network.target

[Service]
Type=simple
WorkingDirectory=/home/user/projetos/Perfil-de-Bruno-Carreira
Environment=PORT=8080
Environment=HOST=0.0.0.0
Environment=DATA_DIR=/home/user/dados/perfil/uploads
Environment=DATA_FILE=/home/user/dados/perfil/dados.json
EnvironmentFile=/home/user/dados/perfil/upload-api.env
ExecStart=/usr/bin/node server/upload-api.mjs
Restart=on-failure
RestartSec=5

[Install]
WantedBy=default.target
```

`~/dados/perfil/upload-api.env` (permissões 600, fora do Git):

```
UPLOAD_TOKEN=<token gerado>
ADMIN_USER=<utilizador do backoffice>
ADMIN_PASSWORD=<palavra-passe do backoffice>
CORS_ORIGINS=http://brunocarreira.ddns.net:5173,http://100.101.55.54:5173,http://192.168.1.88:5173
```

```bash
chmod 600 ~/dados/perfil/upload-api.env
systemctl --user daemon-reload
systemctl --user enable --now perfil-uploads
curl http://127.0.0.1:8080/health
```

O site é servido pelo serviço de sistema `perfil-bruno`
(`vite preview --host 0.0.0.0 --port 5173`, enabled). O proxy para a API
está em `vite.config.js` (dev e preview). Para desenvolver contra a API
de outro servidor, definir `VITE_UPLOAD_API_URL` no `.env` antes do build.

## Backups

- `dados.json` tem sempre a cópia anterior em `dados.json.bak`.
- `server/backup-uploads.sh` cria um arquivo datado dos uploads em
  `~/dados/perfil/backups/` com checksum `.sha256`, mantendo os
  `BACKUP_KEEP` mais recentes. Instalado como timer systemd de
  utilizador (diário às 03:30, mantém 14):

```bash
cp server/systemd/perfil-backup.{service,timer} ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now perfil-backup.timer
systemctl --user list-timers perfil-backup.timer

# Backup manual imediato e verificação:
systemctl --user start perfil-backup.service
cd ~/dados/perfil/backups && sha256sum -c uploads-*.tar.gz.sha256
```

Restaurar uploads (repõe a pasta `uploads/` dentro de `~/dados/perfil/`):

```bash
tar -xzf ~/dados/perfil/backups/uploads-AAAAMMDD-HHMMSS.tar.gz -C ~/dados/perfil/
```

> ⚠️ Estes backups vivem no mesmo cartão SD: protegem de eliminação
> acidental e corrupção, **não** de falha do cartão. Copiar
> periodicamente para fora do Pi, incluindo `dados.json` e o
> `upload-api.env` (guardar no cofre de passwords).

## Limites importantes

- A porta 5173 está reencaminhada no router para o Pi
  (`brunocarreira.ddns.net:5173`): o site e o backoffice são públicos
  na internet, em HTTP simples (sem TLS). A palavra-passe do backoffice
  e o token de sessão viajam sem encriptação — outra razão para usar
  uma palavra-passe forte e exclusiva deste serviço.
- Rodar o `UPLOAD_TOKEN`: gerar novo, atualizar o env e reiniciar
  `perfil-uploads`. Isto também invalida as sessões existentes (o token
  assina as sessões quando `SESSION_SECRET` não está definido).
