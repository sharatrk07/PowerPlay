#!/bin/bash
# Saves the database to ~/backups and keeps the last seven copies.
set -e -o pipefail
cd "$(dirname "$0")"
mkdir -p "$HOME/backups"
file="$HOME/backups/powerplay-$(date +%Y%m%d-%H%M).sql.gz"
docker compose -f compose.prod.yml exec -T postgres pg_dump -U bw boundarywear | gzip > "$file"
ls -1t "$HOME"/backups/powerplay-*.sql.gz | tail -n +8 | xargs -r rm --
echo "Saved $file"
