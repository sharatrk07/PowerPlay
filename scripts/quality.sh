#!/bin/bash
# Quality check against the running app: browser journeys, load test, file sizes.
# Run "docker compose up -d" first. The report is saved to quality-report.txt.
cd "$(dirname "$0")/.." || exit 1
BASE=${BASE_URL:-http://localhost:4200}
if ! curl -sf -o /dev/null "$BASE/api/v1/categories"; then
  echo "ERROR: the app is not answering at $BASE. Run: docker compose up -d"; exit 1
fi

{
  echo "PowerPlay quality check, $(date '+%d %b %Y %H:%M')"

  echo; echo "== 1/3 Browser journeys"
  major=$(node -v 2>/dev/null | sed 's/^v\([0-9]*\).*/\1/')
  if [ "${major:-0}" -lt 20 ]; then
    echo "SKIPPED: needs Node.js 20 or newer, found $(node -v 2>/dev/null || echo none)"
  else
    (cd e2e && npm ci --no-fund --no-audit && npx playwright install chromium && BASE_URL="$BASE" npx playwright test --reporter=list)
  fi

  echo; echo "== 2/3 Load test: 50 shoppers for 30 seconds"
  docker run --rm -i --network boundary-wear_default grafana/k6 run --quiet - < load/products.js

  echo; echo "== 3/3 One 3D player: download size and time on this computer"
  for file in players/blaze.bin players/blaze.json; do
    curl -s -o /dev/null -H 'Accept-Encoding: gzip' -D /tmp/pp-head -w "$file: %{size_download} bytes in %{time_total}s" "$BASE/$file"
    echo ", $(grep -i '^cache-control' /tmp/pp-head | tr -d '\r')"
  done
} 2>&1 | tee quality-report.txt
echo "Saved to quality-report.txt"
