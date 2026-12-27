#!/bin/bash
# Run on the server (Ubuntu), from the project folder: bash deploy/setup.sh
# Safe to run again: it keeps the secrets it made and rebuilds the app.
set -e
cd "$(dirname "$0")"

if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sudo sh
fi

# Oracle's Ubuntu images block web traffic in the machine's own firewall
if command -v iptables >/dev/null; then
  for port in 80 443; do
    sudo iptables -C INPUT -p tcp --dport $port -j ACCEPT 2>/dev/null || sudo iptables -I INPUT -p tcp --dport $port -j ACCEPT
  done
  command -v netfilter-persistent >/dev/null && sudo netfilter-persistent save >/dev/null
fi

if [ ! -f .env ]; then
  read -r -p "Web address without https:// (for example powerplay.duckdns.org): " domain
  echo "Razorpay TEST keys. What you type stays hidden and is saved only in this server's deploy/.env."
  read -r -p "Key id (Enter to skip payments for now): " key_id
  key_secret=""; hook_secret=""
  if [ -n "$key_id" ]; then
    read -r -s -p "Key secret: " key_secret; echo
    read -r -s -p "Webhook secret (make a new one for this site): " hook_secret; echo
  fi
  umask 077
  cat > .env <<ENV
DOMAIN=$domain
DB_PASSWORD=$(openssl rand -hex 24)
JWT_SECRET=$(openssl rand -hex 32)
RAZORPAY_KEY_ID=$key_id
RAZORPAY_KEY_SECRET=$key_secret
RAZORPAY_WEBHOOK_SECRET=$hook_secret
ENV
fi

sudo docker compose -f compose.prod.yml up -d --build

# a database backup every night at 2 am, the last seven are kept
job="0 2 * * * bash $PWD/backup.sh >/dev/null 2>&1"
if command -v crontab >/dev/null; then
  { sudo crontab -l 2>/dev/null | grep -vF "$PWD/backup.sh"; echo "$job"; } | sudo crontab -
fi
echo "Started. In a few minutes open https://$(grep '^DOMAIN=' .env | cut -d= -f2)"
