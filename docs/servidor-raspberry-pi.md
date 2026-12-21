# Armazenamento no Raspberry Pi «server»

O Firebase Storage exige o plano Blaze (pago). Como alternativa gratuita, o
backoffice pode guardar imagens e ficheiros de instalação no Raspberry Pi,
através da API leve em `server/upload-api.mjs` (Node, sem dependências,
streaming — adequada a 1 GB de RAM).

## Arquitetura

```
Browser (backoffice /admin)
  │  POST /projects/:id/images|installers   (Authorization: Bearer <token>)
  ▼
API de uploads no Pi (porta 8080) ──► ~/dados/perfil/uploads/projects/...
  ▲
  │  GET /files/projects/...  (público, com cache longa)
Visitante do portfólio
```

- Os documentos Firestore mantêm o mesmo contrato: `images[]` e
  `installFiles[]` com `name`, `path`, `url`, `size`, `contentType` e agora
  também `provider` (`"pi"` ou `"firebase"`).
- Limites iguais aos das regras Firebase: imagens < 10 MB (só `image/*`),
  instaladores < 500 MB. O upload é em streaming para ficheiro temporário e
  só é renomeado no fim, por isso ficheiros grandes não vão para a RAM.
- Escrita/eliminação exigem `UPLOAD_TOKEN` (comparação em tempo constante).
  O token **não** vai no bundle do site: é introduzido no backoffice e fica
  apenas em `sessionStorage`. Leitura é pública, como no Storage atual.
- CORS configurável com `CORS_ORIGINS` (lista separada por vírgulas).

## Instalar no Pi

```bash
mkdir -p ~/dados/perfil/uploads ~/projetos/Perfil-de-Bruno-Carreira/server
# copiar server/upload-api.mjs para o Pi (scp/git pull)
openssl rand -hex 32   # gerar o UPLOAD_TOKEN e guardar em local seguro
```

Serviço systemd de utilizador (`~/.config/systemd/user/perfil-uploads.service`,
sem precisar de sudo; requer `loginctl enable-linger user` para arrancar no
boot — já estava ativo no Pi e foi assim que ficou instalado a 21/12/2026):

```ini
[Unit]
Description=API de uploads do portfólio (Raspberry Pi)
After=network.target

[Service]
Type=simple
WorkingDirectory=/home/user/projetos/Perfil-de-Bruno-Carreira
Environment=PORT=8080
Environment=HOST=0.0.0.0
Environment=DATA_DIR=/home/user/dados/perfil/uploads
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
CORS_ORIGINS=http://100.101.55.54:5173,http://192.168.1.88:5173
PUBLIC_BASE_URL=http://100.101.55.54:8080
```

```bash
chmod 600 ~/dados/perfil/upload-api.env
systemctl --user daemon-reload
systemctl --user enable --now perfil-uploads
curl http://127.0.0.1:8080/health
```

## Ligar o frontend

No `.env` do site (antes do `npm run build`):

```
VITE_UPLOAD_API_URL=http://100.101.55.54:8080
```

Sem esta variável, o backoffice continua a usar o Firebase Storage.

## Limites importantes

- O Pi só é alcançável na rede local e por Tailscale. Se o site for servido
  do próprio Pi, os downloads funcionam para quem estiver nessa rede. Para
  visitantes na internet seria preciso um domínio/túnel (ex.: Cloudflare
  Tunnel) — não ativar sem decisão do Bruno, porque expõe o Pi.
- `PUBLIC_BASE_URL` deve ser o endereço que os visitantes conseguem abrir;
  é esse URL que fica guardado no Firestore.
- Backups: a pasta `~/dados/perfil/uploads` é a única cópia dos ficheiros.
  Fazer cópia periódica (ex.: `rsync` para o PC ou disco externo) e incluir
  o `upload-api.env` no cofre de passwords.
- Rodar o token: gerar novo, atualizar o `.env` do serviço, reiniciar e
  introduzir o novo token no backoffice.
