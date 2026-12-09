#!/bin/sh
# Запуск на чистом сервере Ubuntu 22.04/24.04. Домен уже должен смотреть на IP сервера (запись A).
# Использование:  sudo sh deploy/install.sh kvest.example.ru почта@для.компаний
set -e
DOMAIN="$1"; CONTACT="$2"
[ -n "$DOMAIN" ] || { echo "Укажите домен: sudo sh deploy/install.sh kvest.example.ru"; exit 1; }
DIR="$(cd "$(dirname "$0")/.." && pwd)"

# Node 22 и Caddy (сам получает и продлевает HTTPS)
if ! node -v 2>/dev/null | grep -q '^v2[2-9]'; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
if ! command -v caddy >/dev/null; then
  apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl gpg
  curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update && apt-get install -y caddy
fi

useradd --system --home /var/lib/kvest --create-home kvest 2>/dev/null || true
mkdir -p /opt/kvest && cp -r "$DIR"/. /opt/kvest/ && rm -f /opt/kvest/server/data.sqlite* && chown -R kvest /opt/kvest

cat > /etc/systemd/system/kvest.service <<S
[Unit]
Description=Kvest Deda Moroza
After=network.target
[Service]
User=kvest
WorkingDirectory=/opt/kvest
Environment=PORT=8080 DB=/var/lib/kvest/data.sqlite TRUST_PROXY=1 NODE_NO_WARNINGS=1 CONTACT=$CONTACT FEEDBACK_TG=kvest_moroz_help
# Демо-оплата: раскомментируйте только для проверки, не для продаж
# Environment=DEMO=1
ExecStart=/usr/bin/node server/server.mjs
Restart=always
[Install]
WantedBy=multi-user.target
S

cat > /etc/caddy/Caddyfile <<C
$DOMAIN {
  encode gzip
  reverse_proxy 127.0.0.1:8080
}
C
systemctl daemon-reload
systemctl enable --now kvest
systemctl restart caddy
sleep 2
curl -fsS -o /dev/null http://127.0.0.1:8080/ && echo "Готово: https://$DOMAIN" || { echo "Сайт не ответил. Смотрите: journalctl -u kvest -n 50"; exit 1; }
echo "Коды для компаний: cd /opt/kvest && sudo -u kvest DB=/var/lib/kvest/data.sqlite node server/codes.mjs new 30 \"Компания\""
echo "Резервная копия базы: /var/lib/kvest/data.sqlite"
