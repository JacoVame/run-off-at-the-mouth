#!/usr/bin/env bash
# After a red frame-rate run: the same scenes on this build and on another commit, alternated on this machine, with the CPU
# work per frame. It judges nothing (the red test stays red): it tells a slower page from a slower machine.
# Usage: scripts/fps-against.sh <commit> [playwright arguments]; without arguments, the tests that failed in the last run.
# Needs dist/ of this build. The table goes to the output and, on GitHub Actions, to the summary of the run.
set -euo pipefail
commit=$1; shift
here=$(pwd); work=$(mktemp -d); port=4331; server=
cleanup() { if [ -n "$server" ]; then kill "$server" 2>/dev/null || true; fi; git worktree remove --force "$work/tree" 2>/dev/null || true; rm -rf "$work"; }
trap cleanup EXIT
export FPS_AGAINST="http://localhost:$port" FPS_OUT="$work/rows"
mkdir "$work/results"
if [ $# -eq 0 ]; then cp test-results/.last-run.json "$work/results/"; set -- --last-failed; fi
git worktree add --quiet --detach "$work/tree" "$commit"
cd "$work/tree"
if cmp -s package-lock.json "$here/package-lock.json"; then ln -s "$here/node_modules" node_modules; else npm ci --silent; fi
npx astro build > "$work/build.log" 2>&1 || { tail -30 "$work/build.log"; exit 1; }
node node_modules/astro/bin/astro.mjs preview --port $port --ignore-lock > "$work/server.log" 2>&1 & server=$!
for _ in $(seq 60); do curl -sf -o /dev/null "$FPS_AGAINST/" && break; sleep 0.5; done
curl -sf -o /dev/null "$FPS_AGAINST/" || { cat "$work/server.log"; exit 1; }
cd "$here"
touch "$FPS_OUT"
npx playwright test --trace off --project=fps --workers=1 --output "$work/results" --pass-with-no-tests /fps.spec /rv31-fps.spec "$@" || true
{ echo "### Frame rate: this build and \`${commit:0:7}\`, alternated on the same machine (medians of 5, CPU x6)"
  echo; echo "Work per frame alike and both slow: the machine. Clearly more work per frame here: the code. Identical pages differed by up to about 20% in a trial (CHI4 spec, 2026-12-31): a smaller difference says nothing."
  echo; echo "| Scene | this build | work per frame | ${commit:0:7} | work per frame |"; echo "|---|---|---|---|---|"
  if [ -s "$FPS_OUT" ]; then cat "$FPS_OUT"; else echo "| no frame-rate scene to compare | | | | |"; fi
} | tee -a "${GITHUB_STEP_SUMMARY:-/dev/null}"
