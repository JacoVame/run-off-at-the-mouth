#!/bin/sh
# Spec H1-C / H1-D3: the gates of CLAUDE.md rule 6 inside the CI image. `refs` rewrites every visual reference.
set -eu
npm test
node scripts/check-contrast.mjs
npx astro build
node scripts/check-dist.mjs
if [ "${1:-}" = "refs" ]; then
  npx playwright test --trace off --update-snapshots=all
else
  CI=1 npx playwright test --trace off
fi
