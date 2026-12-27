#!/bin/bash
# Tries the public setup on your own computer, checks it, then removes it.
# Uses its own database, so your development data is not touched.
cd "$(dirname "$0")" || exit 1
envfile=$(mktemp)
printf 'DOMAIN=localhost\nDB_PASSWORD=%s\nJWT_SECRET=%s\n' "$(openssl rand -hex 24)" "$(openssl rand -hex 32)" > "$envfile"
run() { docker compose -p powerplay-rehearsal --env-file "$envfile" -f compose.prod.yml "$@"; }
trap 'echo "Removing the rehearsal..."; run down -v >/dev/null 2>&1; rm -f "$envfile"' EXIT

run up -d --build || { echo "FAIL: it did not start. Are ports 80 and 443 free?"; exit 1; }
echo "Waiting for the app..."
for i in $(seq 1 90); do
  curl -skf -o /dev/null https://localhost/api/v1/categories && break
  sleep 3
done

failed=0
check() { if [ "$2" = "$3" ]; then echo "PASS: $1"; else echo "FAIL: $1 (expected $3, got $2)"; failed=1; fi; }
code() { curl -sk -o /dev/null -w '%{http_code}' "$@"; }

check "the site opens over HTTPS" "$(code https://localhost/)" 200
check "products load" "$(code https://localhost/api/v1/products)" 200
check "plain http is sent to https" "$(code http://localhost/)" 308
last=""
for i in $(seq 1 15); do
  last=$(code -H 'Content-Type: application/json' -d '{"email":"nobody@example.com","password":"wrong-password"}' https://localhost/api/v1/auth/login)
done
check "repeated wrong logins are slowed down" "$last" 429
[ $failed = 0 ] && echo "All checks passed." || echo "Something failed. Paste this output to Claude."
