#!/usr/bin/env bash
# Isolated local D1. No cloud resources or real credentials required.
set -eu
dir=$(mktemp -d)
export WRANGLER_SEND_METRICS=false
node_modules/.bin/wrangler d1 migrations apply aurastories-db --local --persist-to "$dir"
node_modules/.bin/wrangler dev --local --port 8791 --persist-to "$dir" --var APP_ENV:test --var ADMIN_EMAIL:admin@aurastories.test --var "ADMIN_PASSWORD_HASH:$(node scripts/hash-password.mjs local-dev-password-123)" >"$dir/dev.log" 2>&1 &
pid=$!
trap 'kill "$pid" || true' EXIT
for i in {1..100}; do
  kill -0 "$pid" || exit 1
  curl -sf http://localhost:8791/api/health | grep -q '"env":"test"' && break
  sleep .3
done
kill -0 "$pid"
node scripts/market.mjs
