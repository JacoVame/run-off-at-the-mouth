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

# One HttpClient with automatic redirects off: we want to see the first hop. Invoke-WebRequest with
# -MaximumRedirection 0 raised "Operation is not valid due to the current state of the object" on the
# apex redirect (2026-12-01), the only check that receives a 3xx; HttpClient returns the 3xx as is.
$handler = [System.Net.Http.HttpClientHandler]::new()
$handler.AllowAutoRedirect = $false
$client = [System.Net.Http.HttpClient]::new($handler)
$client.Timeout = [TimeSpan]::FromSeconds(30)

function Get-Hop([string] $Url) {
  $resp = $client.GetAsync($Url).GetAwaiter().GetResult()
  try {
    [pscustomobject]@{
      StatusCode = [int]$resp.StatusCode
      Location   = if ($null -ne $resp.Headers.Location) { $resp.Headers.Location.ToString() } else { '' }
      Content    = $resp.Content.ReadAsStringAsync().GetAwaiter().GetResult()
    }
  } finally { $resp.Dispose() }
}

# Full exception chain: the outer message alone ("see inner exception") hides the real TLS/DNS cause.
function Get-ErrorText($ErrorRecord) {
  $msgs = @(); $e = $ErrorRecord.Exception
  while ($null -ne $e) { $msgs += $e.Message; $e = $e.InnerException }
  $msgs -join ' <- '
}

# 1) Main site over HTTPS (TLS errors throw and are reported as failure).
try {
  $r = Get-Hop "https://www.$Domain/"
  Report ($r.StatusCode -eq 200) "https://www.$Domain/" "HTTP $($r.StatusCode)"
  Report ($r.Content -match 'Run off at the mouth') 'Contenuto' 'titolo del sito presente nella pagina'
} catch {
  Report $false "https://www.$Domain/" (Get-ErrorText $_)
}

# 2) HTTP must redirect to HTTPS (.dev is HSTS-preloaded, HTTPS is mandatory).
try {
  $r = Get-Hop "http://www.$Domain/"
  $loc = $r.Location
  Report (($r.StatusCode -in 301, 302, 307, 308) -and $loc.StartsWith('https://')) "http://www.$Domain/" "HTTP $($r.StatusCode) -> $loc"
} catch {
  Report $false "http://www.$Domain/" (Get-ErrorText $_)
}

# 3) Apex must redirect to www.
try {
  $r = Get-Hop "https://$Domain/"
  $loc = $r.Location
  Report (($r.StatusCode -in 301, 302, 307, 308) -and $loc -like "https://www.$Domain*") "https://$Domain/" "HTTP $($r.StatusCode) -> $loc"
} catch {
  Report $false "https://$Domain/" (Get-ErrorText $_)
}

# 4) Unknown path must give a real 404.
try {
  $r = Get-Hop "https://www.$Domain/questa-pagina-non-esiste/"
  Report ($r.StatusCode -eq 404) 'Pagina inesistente' "HTTP $($r.StatusCode)"
} catch {
  Report $false 'Pagina inesistente' (Get-ErrorText $_)
}

if ($failed -gt 0) {
  Write-Host "`n$failed controllo/i falliti."
  exit 1
}
Write-Host "`nSito raggiungibile e configurato correttamente."
exit 0
