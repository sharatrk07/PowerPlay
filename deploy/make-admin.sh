#!/bin/bash
# Gives an account that has already registered on the site the admin role.
#   bash deploy/make-admin.sh you@example.com
cd "$(dirname "$0")" || exit 1
[ -n "$1" ] || { echo "Usage: bash deploy/make-admin.sh you@example.com"; exit 1; }
echo "UPDATE store.users SET role = 'ADMIN' WHERE lower(email) = lower(:'email');" |
  sudo docker compose -f compose.prod.yml exec -T postgres psql -U bw -d boundarywear -v email="$1"
echo "UPDATE 1 means it worked. Log out and in again."
