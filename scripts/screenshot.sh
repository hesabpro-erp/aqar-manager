#!/usr/bin/env bash
# Capture docs screenshots with headless Chrome (one profile so the session sticks).
set -euo pipefail
BASE="${1:-http://localhost:3000}"
OUT="$(cd "$(dirname "$0")/.." && pwd)/docs/screenshots"
P="$(mktemp -d)"
CHROME="${CHROME:-google-chrome}"
mkdir -p "$OUT"

shot() { # name width height url
  "$CHROME" --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
    --force-device-scale-factor=1 --virtual-time-budget=8000 \
    --user-data-dir="$P" --window-size="$2,$3" --screenshot="$OUT/$1.png" "$4" 2>/dev/null
  echo "saved $1"
}

shot 01-landing 1440 1150 "$BASE/"
shot 02-login 1440 950 "$BASE/login"
shot 03-dashboard 1440 1000 "$BASE/login/demo/admin"
shot 04-listings 1440 1150 "$BASE/app/listings"
shot 05-search 1440 1000 "$BASE/app/search"
shot 06-leads 1440 1100 "$BASE/app/leads"
shot 07-appointments 1440 1000 "$BASE/app/appointments"
shot 08-owners 1440 1150 "$BASE/app/owners"
shot 09-tenants 1440 1100 "$BASE/app/tenants"
shot 10-contracts 1440 1100 "$BASE/app/contracts"
shot 11-commission 1440 1150 "$BASE/app/commission"
shot 12-maintenance 1440 1150 "$BASE/app/maintenance"
shot 13-reports 1440 1250 "$BASE/app/reports"
shot 14-admin 1440 900 "$BASE/app/admin"
shot 15-mobile-agent 420 900 "$BASE/login/demo/agent"
shot 16-mobile-client 420 900 "$BASE/login/demo/client"
rm -rf "$P"
