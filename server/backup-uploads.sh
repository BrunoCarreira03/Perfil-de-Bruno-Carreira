#!/bin/sh
# Backup dos uploads do portfólio guardados no Raspberry Pi.
#
# Cria um arquivo .tar.gz datado (com checksum SHA-256 ao lado) e apaga os
# backups mais antigos, mantendo apenas os BACKUP_KEEP mais recentes.
# A escrita é feita para um ficheiro temporário e só renomeada no fim, por
# isso um backup interrompido nunca fica a parecer válido.
#
# Variáveis de ambiente (todas opcionais):
#   UPLOADS_DIR  pasta a copiar      (omissão: ~/dados/perfil/uploads)
#   BACKUP_DIR   pasta dos backups   (omissão: ~/dados/perfil/backups)
#   BACKUP_KEEP  quantos manter      (omissão: 7)
set -eu

SRC=${UPLOADS_DIR:-"$HOME/dados/perfil/uploads"}
DEST=${BACKUP_DIR:-"$HOME/dados/perfil/backups"}
KEEP=${BACKUP_KEEP:-7}

case "$KEEP" in
  ''|*[!0-9]*|0)
    echo "Erro: BACKUP_KEEP tem de ser um número inteiro >= 1 (recebido: '$KEEP')." >&2
    exit 1
    ;;
esac

# Remover barras finais para o basename/dirname funcionarem bem.
while [ "$SRC" != "/" ] && [ "${SRC%/}" != "$SRC" ]; do SRC=${SRC%/}; done
while [ "$DEST" != "/" ] && [ "${DEST%/}" != "$DEST" ]; do DEST=${DEST%/}; done

if [ -z "$SRC" ] || [ "$SRC" = "/" ] || [ ! -d "$SRC" ]; then
  echo "Erro: pasta de uploads não encontrada: '$SRC'." >&2
  exit 1
fi

mkdir -p "$DEST"
chmod 700 "$DEST"

# Evitar dois backups ao mesmo tempo (ex.: timer + execução manual).
LOCK="$DEST/.backup.lock"
if ! mkdir "$LOCK" 2>/dev/null; then
  echo "Erro: já há um backup a correr (lock em $LOCK)." >&2
  exit 1
fi

TMP=""
cleanup() {
  [ -n "$TMP" ] && rm -f "$TMP"
  rmdir "$LOCK" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

STAMP=$(date +%Y%m%d-%H%M%S)
NAME="uploads-$STAMP.tar.gz"
SUFFIX=1
while [ -e "$DEST/$NAME" ]; do
  NAME="uploads-$STAMP-$SUFFIX.tar.gz"
  SUFFIX=$((SUFFIX + 1))
done

TMP="$DEST/.tmp-$NAME.$$"
tar -czf "$TMP" -C "$(dirname "$SRC")" "$(basename "$SRC")"
chmod 600 "$TMP"
mv "$TMP" "$DEST/$NAME"
TMP=""

(cd "$DEST" && sha256sum "$NAME" > "$NAME.sha256")
chmod 600 "$DEST/$NAME.sha256"

# Retenção: manter só os $KEEP backups mais recentes (por data de modificação).
set -- "$DEST"/uploads-*.tar.gz
if [ -e "$1" ] && [ "$#" -gt "$KEEP" ]; then
  ls -t "$@" | tail -n "+$((KEEP + 1))" | while IFS= read -r OLD; do
    rm -f "$OLD" "$OLD.sha256"
  done
fi

echo "Backup criado: $DEST/$NAME"
