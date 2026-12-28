#!/bin/bash
# A public trial of the store from this computer, at an address that stays the same.
#   bash deploy/trial.sh                        start, or update after a code change
#   bash deploy/trial.sh admin you@example.com  make a registered account an admin
#   bash deploy/trial.sh secret                 copy the webhook secret again
#   bash deploy/trial.sh stop                   close the public link
# It has its own database, so your development data is not touched.
set -e
cd "$(dirname "$0")"
envfile=trial.env
compose() { docker compose --env-file "$envfile" -f compose.prod.yml -f compose.trial.yml "$@"; }
value() { grep "^$1=" "$2" 2>/dev/null | tail -1 | cut -d= -f2-; }
copy_secret() {
  if command -v pbcopy >/dev/null; then
    value RAZORPAY_WEBHOOK_SECRET "$envfile" | tr -d '\n' | pbcopy
    echo "The webhook secret is copied. Paste it into Razorpay; it is not shown here."
  else
    echo "The webhook secret is in deploy/$envfile."
  fi
}

case "$1" in
  stop) compose stop share; exit ;;
  secret) copy_secret; exit ;;
  admin)
    [ -n "$2" ] || { echo "Usage: bash deploy/trial.sh admin you@example.com"; exit 1; }
    echo "UPDATE store.users SET role = 'ADMIN' WHERE lower(email) = lower(:'email');" |
      compose exec -T postgres psql -U bw -d boundarywear -v email="$2"
    echo "UPDATE 1 means it worked. Log out and in again."
    exit ;;
esac

[ -f "$HOME/.zrok2/environment.json" ] || { echo "ERROR: zrok is not enabled on this computer."; exit 1; }

if [ ! -f "$envfile" ]; then
  dev=../infra/compose/.env
  key_id=$(value RAZORPAY_KEY_ID "$dev"); key_secret=$(value RAZORPAY_KEY_SECRET "$dev")
  case "$key_id" in
    rzp_test_*) ;;
    *) echo "ERROR: no Razorpay TEST key found in infra/compose/.env"; exit 1 ;;
  esac
  (umask 077; cat > "$envfile" <<ENV
DOMAIN=unused.localhost
ZROK_NAME=powerplay$(openssl rand -hex 3)
DB_PASSWORD=$(openssl rand -hex 24)
JWT_SECRET=$(openssl rand -hex 32)
RAZORPAY_KEY_ID=$key_id
RAZORPAY_KEY_SECRET=$key_secret
RAZORPAY_WEBHOOK_SECRET=$(openssl rand -hex 24)
ENV
  )
fi
name=$(value ZROK_NAME "$envfile")

# reserve the address once
if [ ! -f .trial-name-reserved ]; then
  compose run --rm --no-deps share create name -n public "$name" || { echo "ERROR: zrok did not reserve the name (see above)."; exit 1; }
  touch .trial-name-reserved
fi

# the development copy would compete for memory and may have its own link open
(cd .. && docker compose --profile share stop >/dev/null 2>&1) || true

compose up -d --build postgres store-service chat-service web share
echo "Waiting for the public address..."
url=""
for i in $(seq 1 90); do
  url=$(compose logs share 2>/dev/null | grep -oE "$name\.[A-Za-z0-9.-]*zrok\.io" | tail -1)
  url="https://${url:-$name.shares.zrok.io}"
  curl -sf -o /dev/null -H 'skip_zrok_interstitial: 1' "$url/api/v1/categories" && break
  if [ "$i" = 90 ]; then
    echo "ERROR: $url did not answer. Last lines from zrok:"; compose logs --tail 15 share; exit 1
  fi
  sleep 3
done
echo
echo "Store:    $url"
echo "Webhook:  $url/api/v1/payments/razorpay/webhook"
copy_secret
