#!/usr/bin/env sh
# Writes a .env with fresh random secrets for docker compose. Never commit .env.
set -eu
if [ -f .env ]; then echo ".env already exists; delete it first to regenerate." >&2; exit 1; fi
umask 077   # .env readable by you only
{
  echo "SESSION_SECRET=$(openssl rand -hex 32)"
  echo "MONGO_ROOT_PASSWORD=$(openssl rand -hex 24)"
  echo "MONGO_APP_PASSWORD=$(openssl rand -hex 24)"
} > .env
echo "Wrote .env (mode 600). Start with: docker compose up --build"
