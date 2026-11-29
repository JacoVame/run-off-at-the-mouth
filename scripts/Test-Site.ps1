#!/usr/bin/env pwsh
<#
.SYNOPSIS
  Smoke test of the published site: HTTPS, redirects, basic content.
.DESCRIPTION
  Exit code 0 = all good, 1 = at least one check failed. Requires PowerShell 7+.
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory)] [string] $Domain
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$failed = 0
function Report([bool] $ok, [string] $label, [string] $detail) {
  $mark = if ($ok) { 'OK    ' } else { 'ERRORE' }
  Write-Host ("[{0}] {1} - {2}" -f $mark, $label, $detail)
  if (-not $ok) { $script:failed++ }
}

function Get-Hop([string] $Url) {
  # No automatic redirects: we want to see the first hop.
  Invoke-WebRequest -Uri $Url -MaximumRedirection 0 -SkipHttpErrorCheck -TimeoutSec 30
}

# 1) Main site over HTTPS (TLS errors throw and are reported as failure).
try {
  $r = Get-Hop "https://www.$Domain/"
  Report ($r.StatusCode -eq 200) "https://www.$Domain/" "HTTP $($r.StatusCode)"
  Report ($r.Content -match 'Run off at the mouth') 'Contenuto' 'titolo del sito presente nella pagina'
} catch {
  Report $false "https://www.$Domain/" $_.Exception.Message
}

# 2) HTTP must redirect to HTTPS (.dev is HSTS-preloaded, HTTPS is mandatory).
try {
  $r = Get-Hop "http://www.$Domain/"
  $loc = [string]($r.Headers['Location'] | Select-Object -First 1)
  Report (($r.StatusCode -in 301, 302, 307, 308) -and $loc.StartsWith('https://')) "http://www.$Domain/" "HTTP $($r.StatusCode) -> $loc"
} catch {
  Report $false "http://www.$Domain/" $_.Exception.Message
}

# 3) Apex must redirect to www.
try {
  $r = Get-Hop "https://$Domain/"
  $loc = [string]($r.Headers['Location'] | Select-Object -First 1)
  Report (($r.StatusCode -in 301, 302, 307, 308) -and $loc -like "https://www.$Domain*") "https://$Domain/" "HTTP $($r.StatusCode) -> $loc"
} catch {
  Report $false "https://$Domain/" $_.Exception.Message
}

# 4) Unknown path must give a real 404.
try {
  $r = Get-Hop "https://www.$Domain/questa-pagina-non-esiste/"
  Report ($r.StatusCode -eq 404) 'Pagina inesistente' "HTTP $($r.StatusCode)"
} catch {
  Report $false 'Pagina inesistente' $_.Exception.Message
}

if ($failed -gt 0) {
  Write-Host "`n$failed controllo/i falliti."
  exit 1
}
Write-Host "`nSito raggiungibile e configurato correttamente."
exit 0
