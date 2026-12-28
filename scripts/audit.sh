#!/usr/bin/env bash
# Logged-in route audit: every sidebar page for every role, plus the mutations.
set -uo pipefail
BASE="${1:-http://localhost:3000}"
fail=0
login() { curl -s -c "/tmp/aq-$1.txt" -o /dev/null "$BASE/login/demo/$1"; }

check() { # role expected path
  local code
  code=$(curl -s -b "/tmp/aq-$1.txt" -o /dev/null -w '%{http_code}' "$BASE$3")
  if [ "$code" != "$2" ]; then echo "FAIL $1 $3 -> $code (want $2)"; fail=1; else echo "ok   $1 $3 -> $code"; fi
}

login admin; login agent; login client

for p in /app /app/listings /app/search /app/leads /app/appointments /app/owners /app/tenants /app/contracts /app/commission /app/maintenance /app/reports /app/admin; do check admin 200 "$p"; done
check admin 302 /m/agent
check admin 302 /m/client
for p in /m/agent "/m/agent?act=visit" "/m/agent?act=leads"; do check agent 200 "$p"; done
check agent 302 /app
check agent 302 /m/client
for p in /m/client "/m/client?act=pay" "/m/client?act=book" "/m/client?act=request"; do check client 200 "$p"; done
check client 302 /app
check client 302 /m/agent

# anonymous
for p in / /login /api/health; do
  code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE$p")
  if [ "$code" != "200" ]; then echo "FAIL anon $p -> $code"; fail=1; else echo "ok   anon $p -> $code"; fi
done
code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/app")
if [ "$code" != "302" ]; then echo "FAIL anon /app -> $code"; fail=1; else echo "ok   anon /app -> 302"; fi

# mutations
m() { # role expected label path data
  local code
  code=$(curl -s -b "/tmp/aq-$1.txt" -o /dev/null -w '%{http_code}' -X POST ${5:+--data "$5"} "$BASE$3")
  if [ "$code" != "$2" ]; then echo "FAIL post $4 -> $code (want $2)"; fail=1; else echo "ok   post $4 -> $code"; fi
}
m admin 302 /app/admin settings "brand_name=Aqar+Manager&support_phone=0100+774+2211&collection_target=95"
m agent 302 /m/agent/visit visit "appointment_id=1&note=اختبار"
m client 302 /m/client/request request "kind=سباكة&description=اختبار"
m client 302 /m/client/book book "property_id=5&day=2027-01-10&time=18:00"

exit $fail
