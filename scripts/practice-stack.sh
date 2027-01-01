#!/usr/bin/env bash
# Starts a throwaway practice copy of Supabase on this computer (needs Docker).
# It is only for testing and never touches your real data. Running it again resets it.
set -euo pipefail
cd "$(dirname "$0")/.."
PW=practice-only
JWT=practice-only-secret-with-at-least-32-characters
docker rm -f bb-db bb-auth bb-rest bb-mail >/dev/null 2>&1 || true
docker network create bb >/dev/null 2>&1 || true
docker run -d --name bb-db --network bb --add-host host.docker.internal:host-gateway -e POSTGRES_PASSWORD=$PW -e JWT_SECRET=$JWT supabase/postgres:17.12.0.012 >/dev/null
for _ in $(seq 60); do docker logs bb-db 2>&1 | grep -q "PostgreSQL init process complete" && docker exec bb-db pg_isready -h 127.0.0.1 -q && break; sleep 1; done
psql_db() { docker exec -i -e PGPASSWORD=$PW bb-db psql -h 127.0.0.1 -q -v ON_ERROR_STOP=1 -U "$1" postgres; }
echo "alter user supabase_auth_admin password '$PW'; alter user authenticator password '$PW';" | psql_db supabase_admin
docker run -d --name bb-mail --network bb -p 54324:8025 axllent/mailpit:latest >/dev/null
docker run -d --name bb-auth --network bb -p 9999:9999 \
  -v "$PWD/supabase/templates:/templates:ro" \
  -e GOTRUE_API_HOST=0.0.0.0 -e GOTRUE_API_PORT=9999 -e API_EXTERNAL_URL=http://localhost:54321/auth/v1 \
  -e GOTRUE_DB_DRIVER=postgres -e GOTRUE_DB_DATABASE_URL="postgres://supabase_auth_admin:$PW@bb-db:5432/postgres" \
  -e GOTRUE_SITE_URL=http://localhost:3000 -e GOTRUE_URI_ALLOW_LIST="http://localhost:3000/**" \
  -e GOTRUE_JWT_SECRET=$JWT -e GOTRUE_JWT_EXP=3600 -e GOTRUE_JWT_AUD=authenticated \
  -e GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated -e GOTRUE_JWT_ADMIN_ROLES=service_role \
  -e GOTRUE_EXTERNAL_EMAIL_ENABLED=true -e GOTRUE_MAILER_AUTOCONFIRM=false -e GOTRUE_DISABLE_SIGNUP=false \
  -e GOTRUE_SMTP_HOST=bb-mail -e GOTRUE_SMTP_PORT=1025 -e GOTRUE_SMTP_ADMIN_EMAIL=board@example.com \
  -e GOTRUE_SMTP_SENDER_NAME="Becoming Board" -e GOTRUE_SMTP_MAX_FREQUENCY=1s -e GOTRUE_RATE_LIMIT_EMAIL_SENT=1000 \
  -e GOTRUE_MAILER_OTP_LENGTH=6 \
  -e GOTRUE_MAILER_TEMPLATES_MAGIC_LINK="http://host.docker.internal:54321/templates/magic_link.html" \
  --add-host host.docker.internal:host-gateway supabase/gotrue:v2.200.0 >/dev/null
for _ in $(seq 40); do curl -sf localhost:9999/health >/dev/null && break; sleep 1; done
cat supabase/setup.sql | psql_db postgres
cat supabase/setup-2.sql | psql_db postgres
# The practice copy must never call the live site.
echo "update private.reminder_setup set site = 'http://host.docker.internal:3000'" | psql_db postgres
docker run -d --name bb-rest --network bb -p 54330:3000 \
  -e PGRST_DB_URI="postgres://authenticator:$PW@bb-db:5432/postgres" -e PGRST_DB_SCHEMAS=public \
  -e PGRST_DB_ANON_ROLE=anon -e PGRST_JWT_SECRET=$JWT postgrest/postgrest:latest >/dev/null
echo "Practice database ready. Now run: node scripts/practice-gateway.mjs"
