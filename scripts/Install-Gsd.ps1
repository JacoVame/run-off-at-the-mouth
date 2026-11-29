#requires -Version 7
# Installs GSD (get-shit-done-cc) for Claude Code, project-local, pinned, reduced profile.
# Run from the repo root, in the environment where Claude Code runs (.claude/ is gitignored on purpose:
# the installer writes absolute paths of that environment).
$ErrorActionPreference = 'Stop'
$GsdVersion = '1.42.3'   # audited 2026-11-29: official repo gsd-build/get-shit-done, no install scripts
npx -y "get-shit-done-cc@$GsdVersion" --claude --local --profile=standard
if ($LASTEXITCODE -ne 0) { throw "GSD installer failed ($LASTEXITCODE)" }
node scripts/portable-gsd-hooks.cjs .claude/settings.json
Write-Host "GSD $GsdVersion installed in ./.claude -> open Claude Code here and run /gsd-help"
