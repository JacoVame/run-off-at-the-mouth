#!/bin/sh
# Spec H1-C: shared entry point for the compose services. node_modules lives in a named volume (Linux binaries,
# never the host's), and is reinstalled only when package-lock.json changes.
set -eu
cd /app
want=$(sha256sum package-lock.json | cut -d' ' -f1)
have=$(cat node_modules/.lock-sha 2>/dev/null || true)
if [ "$want" != "$have" ]; then
  echo "[entry] package-lock.json changed: npm ci"
  npm ci --no-audit --no-fund
  echo "$want" > node_modules/.lock-sha
fi
exec "$@"
