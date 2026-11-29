#!/usr/bin/env bash
# Installs GSD (get-shit-done-cc) for Claude Code, project-local, pinned and with the reduced profile.
# Run it from the repo root, in the environment where Claude Code runs. The installer writes absolute
# paths of THAT environment into .claude/, which is why .claude/ is gitignored and never committed.
set -euo pipefail
GSD_VERSION="1.42.3"   # audited 2026-11-29: official repo gsd-build/get-shit-done, no install scripts
npx -y "get-shit-done-cc@${GSD_VERSION}" --claude --local --profile=standard
# The installer registers hooks with an absolute node path; make it portable.
node scripts/portable-gsd-hooks.cjs .claude/settings.json
echo "GSD ${GSD_VERSION} installed in ./.claude  ->  open Claude Code here and run /gsd-help"
