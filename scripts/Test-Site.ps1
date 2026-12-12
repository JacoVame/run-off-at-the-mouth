#!/usr/bin/env pwsh
<#
.SYNOPSIS
  Smoke test of the published site on Cloudflare (spec H1, criteria H1-1, H1-3, H1-4, H1-5, H1-10).
.DESCRIPTION
  -Canonical is the site's origin host; every host in -Redirects must answer, over HTTP and HTTPS, with exactly one
  301 to the same path and query on the canonical host. Exit code 0 = all good, 1 = at least one check failed.
  Requires PowerShell 7+.
.EXAMPLE
  ./scripts/Test-Site.ps1 -Canonical run-off-at-the-mouth.me -Redirects run-off-at-the-mouth.net,run-off-at-the-mouth.info,www.run-off-at-the-mouth.me
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory)] [string] $Canonical,
  [string[]] $Redirects = @()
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
# -MaximumRedirection 0 raised "Operation is not valid due to the current state of the object" on a 3xx
# (2026-12-01); HttpClient returns the 3xx as is.
$handler = [System.Net.Http.HttpClientHandler]::new()
$handler.AllowAutoRedirect = $false
$client = [System.Net.Http.HttpClient]::new($handler)
$client.Timeout = [TimeSpan]::FromSeconds(30)

function Get-Hop([string] $Url) {
  $resp = $client.GetAsync($Url).GetAwaiter().GetResult()
  try {
    $h = @{}
    foreach ($kv in $resp.Headers) { $h[$kv.Key.ToLowerInvariant()] = ($kv.Value -join ', ') }
    [pscustomobject]@{
      StatusCode = [int]$resp.StatusCode
      Location   = if ($null -ne $resp.Headers.Location) { $resp.Headers.Location.ToString() } else { '' }
      Headers    = $h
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

function Check([string] $Label, [scriptblock] $Body) {
  try { & $Body } catch { Report $false $Label (Get-ErrorText $_) }
}

$base = "https://$Canonical"

# 1) Canonical over HTTPS, served by Cloudflare, HSTS as decided in H1-D6 (TLS errors throw and count as failure).
Check "$base/" {
  $r = Get-Hop "$base/"
  Report ($r.StatusCode -eq 200) "$base/" "HTTP $($r.StatusCode)"
  Report ($r.Content -match 'Run off at the mouth') 'Contenuto' 'titolo del sito presente nella pagina'
  Report ($r.Headers.ContainsKey('cf-ray')) 'Servito da Cloudflare' ("cf-ray: {0}" -f $r.Headers['cf-ray'])
  $hsts = $r.Headers['strict-transport-security']
  Report ($hsts -eq 'max-age=31536000') 'HSTS' "valore: $hsts"
}

# 2) HTTP must redirect to HTTPS on the canonical host.
Check "http://$Canonical/" {
  $r = Get-Hop "http://$Canonical/"
  # Compare the parsed scheme and host, not a text prefix (https://host.attacker.example would pass a prefix test).
  $u = $null
  $okLoc = [Uri]::TryCreate($r.Location, [UriKind]::Absolute, [ref]$u) -and $u.Scheme -eq 'https' -and $u.Host -eq $Canonical
  Report (($r.StatusCode -in 301, 308) -and $okLoc) "http://$Canonical/" "HTTP $($r.StatusCode) -> $($r.Location)"
}

# 3) Missing trailing slash: one redirect to the slash form; unknown path: a real 404 (as on GitHub Pages).
Check "$base/leggi" {
  $r = Get-Hop "$base/leggi"
  $loc = $r.Location
  Report (($r.StatusCode -in 301, 302, 307, 308) -and ($loc -eq '/leggi/' -or $loc -eq "$base/leggi/")) "$base/leggi" "HTTP $($r.StatusCode) -> $loc"
}
Check 'Pagina inesistente' {
  $r = Get-Hop "$base/questa-pagina-non-esiste/"
  Report ($r.StatusCode -eq 404) 'Pagina inesistente' "HTTP $($r.StatusCode)"
}

# 4) Every other host: exactly one 301 to the canonical host, path and query kept, over HTTP and HTTPS.
$probe = '/leggi/?q=h1'
foreach ($h in $Redirects) {
  foreach ($scheme in 'https', 'http') {
    $url = "${scheme}://$h$probe"
    Check $url {
      $r = Get-Hop $url
      Report (($r.StatusCode -eq 301) -and ($r.Location -eq "$base$probe")) $url "HTTP $($r.StatusCode) -> $($r.Location)"
    }
  }
}

if ($failed -gt 0) {
  Write-Host "`n$failed controllo/i falliti."
  exit 1
}
Write-Host "`nSito raggiungibile e configurato correttamente."
exit 0
