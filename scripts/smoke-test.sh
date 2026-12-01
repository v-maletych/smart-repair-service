#!/usr/bin/env bash
# End-to-end API smoke test of the full repair workflow (TC-32) + key negative cases.
# Usage: ./scripts/smoke-test.sh [base_url]   (default http://localhost:8080/api). Requires curl + jq, dev seed data.
set -uo pipefail
API=${1:-http://localhost:8080/api}
PASS=0; FAIL=0

check() { # name expected actual
  if [[ "$2" == "$3" ]]; then echo "  ✓ $1 ($3)"; PASS=$((PASS+1)); else echo "  ✗ $1: expected $2, got $3"; FAIL=$((FAIL+1)); fi
}
req() { # method path token [json] -> sets CODE, BODY
  local m=$1 p=$2 t=$3 d=${4:-}
  local args=(-s -o /tmp/srs_body -w '%{http_code}' -X "$m" "$API$p" -H 'Content-Type: application/json')
  [[ -n $t ]] && args+=(-H "Authorization: Bearer $t")
  [[ -n $d ]] && args+=(-d "$d")
  CODE=$(curl "${args[@]}"); BODY=$(cat /tmp/srs_body)
}
login() { req POST /auth/login "" "{\"email\":\"$1\",\"password\":\"$2\"}"; echo "$BODY" | jq -r .token; }

echo "== Auth"
req GET /requests ""; check "TC-06 no token -> 401" 401 "$CODE"
req POST /auth/register "" '{"email":"weak@test.local","password":"12345","fullName":"Weak"}'; check "TC-07 weak password -> 400" 400 "$CODE"
EMAIL="client$RANDOM$RANDOM@test.local"
req POST /auth/register "" "{\"email\":\"$EMAIL\",\"password\":\"Passw0rd\",\"fullName\":\"Smoke Client\",\"phone\":\"+380501234567\"}"
check "TC-01 register -> 201" 201 "$CODE"; CLIENT=$(echo "$BODY" | jq -r .token)
req POST /auth/register "" "{\"email\":\"$EMAIL\",\"password\":\"Passw0rd\",\"fullName\":\"Dup\"}"; check "TC-02 duplicate email -> 409" 409 "$CODE"
req POST /auth/login "" '{"email":"tech@repair.local","password":"wrong"}'; check "TC-04 wrong password -> 401" 401 "$CODE"
TECH=$(login tech@repair.local Tech123!); TECH2=$(login tech2@repair.local Tech123!)
OTHER=$(login client2@repair.local Client123!); ADMIN=$(login admin@repair.local Admin123!)

echo "== Client creates device + request (Mobile -> Web)"
req POST /devices "$CLIENT" '{"deviceType":"PHONE","brand":"Apple","model":"iPhone 14","serialNumber":"SMOKE1"}'
check "create device -> 201" 201 "$CODE"; DEV=$(echo "$BODY" | jq -r .id); QR=$(echo "$BODY" | jq -r .qrToken)
req POST /requests "$CLIENT" "{\"deviceId\":$DEV,\"problemDescription\":\"abc\"}"; check "TC-33 short description -> 400" 400 "$CODE"
req POST /requests "$OTHER" "{\"deviceId\":$DEV,\"problemDescription\":\"Foreign device request\"}"; check "TC-09 foreign device -> 404" 404 "$CODE"
req POST /requests "$CLIENT" "{\"deviceId\":$DEV,\"problemDescription\":\"Screen flickers and battery drains fast\",\"contactPreference\":\"APP\"}"
check "TC-08 create request -> 201" 201 "$CODE"; RID=$(echo "$BODY" | jq -r .id)
req GET "/requests?scope=queue&size=100" "$TECH"; check "technician sees it in queue" true "$(echo "$BODY" | jq "[.content[].id] | index($RID) != null")"

echo "== Photo upload"
printf '\xff\xd8\xff\xe0fakejpeg' > /tmp/srs_photo.jpg; printf 'MZ-not-an-image' > /tmp/srs_bad.exe
CODE=$(curl -s -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $CLIENT" -F "file=@/tmp/srs_photo.jpg;type=image/jpeg" "$API/requests/$RID/attachments"); check "TC-10 jpeg upload -> 201" 201 "$CODE"
CODE=$(curl -s -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $CLIENT" -F "file=@/tmp/srs_bad.exe" "$API/requests/$RID/attachments"); check "TC-11 bad file -> 400" 400 "$CODE"

echo "== Technician: accept, diagnose, estimate"
req POST /requests/$RID/accept "$CLIENT"; check "TC-13 client cannot accept -> 403" 403 "$CODE"
req POST /requests/$RID/accept "$TECH"; check "TC-12 accept -> 200" 200 "$CODE"
check "status ACCEPTED" ACCEPTED "$(echo "$BODY" | jq -r .status)"
req POST /requests/$RID/accept "$TECH2"; check "TC-14 second accept -> 404/409" 404 "$CODE"
req POST /requests/$RID/start-diagnostics "$TECH2"; check "TC-15 other technician -> 404" 404 "$CODE"
req POST /requests/$RID/start-diagnostics "$TECH"; check "start diagnostics" DIAGNOSING "$(echo "$BODY" | jq -r .status)"
req POST /requests/$RID/operations "$TECH" '{"name":"Display replacement","laborCost":800,"durationMinutes":90}'
check "add operation -> 201" 201 "$CODE"; OP=$(echo "$BODY" | jq -r .id)
req GET "/parts?search=SCR-IP13" "$TECH"; PART=$(echo "$BODY" | jq -r '.content[0].id'); STOCK_BEFORE=$(echo "$BODY" | jq -r '.content[0].availableQuantity')
req POST /requests/$RID/estimates "$TECH" "{\"estimatedDays\":2,\"parts\":[{\"partId\":$PART,\"quantity\":1}]}"
check "create draft estimate -> 201" 201 "$CODE"; EST=$(echo "$BODY" | jq -r .id); check "server-side total 800+3200" true "$(echo "$BODY" | jq '.totalAmount == 4000')"
req POST /estimates/$EST/send "$TECH"; check "TC-16 send without diagnostic -> 422" 422 "$CODE"
req PUT /requests/$RID/diagnostic "$TECH" '{"faultCategory":"SCREEN","findings":"OLED panel damaged","recommendations":"Replace display"}'
check "save diagnostic -> 200" 200 "$CODE"
req POST /requests/$RID/start-repair "$TECH"; check "TC-22 repair before approval -> 409" 409 "$CODE"
req POST /estimates/$EST/send "$TECH"; check "TC-17 send estimate -> 200" 200 "$CODE"
req GET /notifications/unread-count "$CLIENT"; check "TC-27 client has notifications" true "$(echo "$BODY" | jq '.count >= 2')"

echo "== Client: reject, technician revises, client approves (Web -> Mobile -> Web)"
req POST /estimates/$EST/approve "$OTHER"; check "TC-19 foreign client approve -> 404" 404 "$CODE"
req POST /estimates/$EST/reject "$CLIENT" '{"comment":""}'; check "TC-21 reject without comment -> 400" 400 "$CODE"
req POST /estimates/$EST/reject "$CLIENT" '{"comment":"Too expensive, battery only please"}'; check "TC-21 reject -> 200" 200 "$CODE"
req POST /requests/$RID/estimates "$TECH" '{"estimatedDays":1,"operationIds":[],"parts":[{"partId":'"$PART"',"quantity":1}]}'
check "revised estimate v2 (without labor) -> 201" 201 "$CODE"; EST2=$(echo "$BODY" | jq -r .id); check "version 2" 2 "$(echo "$BODY" | jq -r .versionNo)"
req POST /estimates/$EST2/send "$TECH"; check "send v2" 200 "$CODE"
req POST /estimates/$EST/approve "$CLIENT"; check "approve outdated v1 -> 409" 409 "$CODE"
req POST /estimates/$EST2/approve "$CLIENT"; check "TC-18 approve v2 -> 200" 200 "$CODE"
req POST /estimates/$EST2/approve "$CLIENT"; check "double approve -> 409" 409 "$CODE"
req GET "/parts?search=SCR-IP13" "$TECH"; check "part reserved" $((STOCK_BEFORE-1)) "$(echo "$BODY" | jq -r '.content[0].availableQuantity')"
req POST /requests/$RID/cancel "$CLIENT"; check "TC-25 cancel after approval -> 409" 409 "$CODE"

echo "== Repair and completion"
req POST /requests/$RID/start-repair "$TECH"; check "TC-23 start repair" IN_REPAIR "$(echo "$BODY" | jq -r .status)"
req POST /requests/$RID/ready "$TECH"; check "ready (no approved labor) -> 200" 200 "$CODE"
req POST /requests/$RID/complete "$TECH"; check "TC-24 complete" COMPLETED "$(echo "$BODY" | jq -r .status)"
req GET /requests/$RID/history "$CLIENT"; check "TC-32 history entries" 10 "$(echo "$BODY" | jq length)"

echo "== QR, cancel, admin, analytics"
req GET /devices/qr/$QR "$CLIENT"; check "TC-28 own QR -> 200" 200 "$CODE"
req GET /devices/qr/$QR "$OTHER"; check "TC-29 foreign QR -> 404" 404 "$CODE"
req POST /devices "$CLIENT" '{"deviceType":"LAPTOP","brand":"HP","model":"Envy"}'; DEV2=$(echo "$BODY" | jq -r .id)
req POST /requests "$CLIENT" "{\"deviceId\":$DEV2,\"problemDescription\":\"Does not boot after update\"}"; RID2=$(echo "$BODY" | jq -r .id)
req POST /requests/$RID2/cancel "$CLIENT" '{"comment":"Fixed it myself"}'; check "TC-26 cancel before approval" CANCELLED "$(echo "$BODY" | jq -r .status)"
req GET /admin/users "$TECH"; check "technician -> admin API 403" 403 "$CODE"
req GET "/admin/users?role=CLIENT&search=smoke" "$ADMIN"; check "admin lists users" 200 "$CODE"
UID_=$(echo "$BODY" | jq -r '.content[0].id')
req PATCH /admin/users/$UID_/active "$ADMIN" '{"active":false}'; check "TC-31 block user" false "$(echo "$BODY" | jq -r .active)"
req GET /requests "$CLIENT"; check "TC-31 blocked token rejected -> 401" 401 "$CODE"
req POST /auth/login "" "{\"email\":\"$EMAIL\",\"password\":\"Passw0rd\"}"; check "TC-05 blocked login -> 401" 401 "$CODE"
req GET /analytics/failures "$TECH"; check "TC-30 analytics -> 200" 200 "$CODE"
req GET /analytics/dashboard "$OTHER"; check "client -> analytics 403" 403 "$CODE"
req DELETE /requests/$RID "$TECH"; check "unsupported method -> 405" 405 "$CODE"

echo; echo "Passed: $PASS, failed: $FAIL"; [[ $FAIL -eq 0 ]]
