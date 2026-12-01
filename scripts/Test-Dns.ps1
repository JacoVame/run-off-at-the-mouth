#!/usr/bin/env pwsh
<#
.SYNOPSIS
  Checks that DNS for the domain points to GitHub Pages.
.DESCRIPTION
  Uses Cloudflare DNS-over-HTTPS so it works the same on Windows, Linux and macOS
  (Resolve-DnsName is Windows-only). Exit code 0 = all good, 1 = at least one check failed.
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory)] [string] $Domain,
  [Parameter(Mandatory)] [string] $GitHubUser
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# Official GitHub Pages apex addresses. Source (retrieved 2026-12-01):
# https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site
$expectedA = @('185.199.108.153', '185.199.109.153', '185.199.110.153', '185.199.111.153')
$expectedAAAA = @('2606:50c0:8000::153', '2606:50c0:8001::153', '2606:50c0:8002::153', '2606:50c0:8003::153')
# DNS RR type numbers, used to keep only the answers of the asked type (a resolver may add CNAME hops).
$rrType = @{ A = 1; CNAME = 5; AAAA = 28; CAA = 257 }

function Get-Dns {
  param([string] $Name, [string] $Type)
  $uri = "https://cloudflare-dns.com/dns-query?name=$Name&type=$Type"
  $r = Invoke-RestMethod -Uri $uri -Headers @{ accept = 'application/dns-json' } -TimeoutSec 20
  if ($null -eq $r.PSObject.Properties['Answer']) { return @() }
  @($r.Answer | Where-Object { $_.type -eq $rrType[$Type] } | ForEach-Object { $_.data.TrimEnd('.') })
}

# CAA data comes either as presentation text (0 issue "letsencrypt.org") or, from some resolvers,
# in RFC 3597 generic form (\# <len> <hex bytes>): flags, tag length, tag, value.
function ConvertFrom-Caa([string] $Data) {
  if ($Data -match '^\\#\s+\d+\s+(.+)$') {
    $bytes = @($Matches[1] -split '\s+' | Where-Object { $_ } | ForEach-Object { [Convert]::ToByte($_, 16) })
    $tagLen = $bytes[1]
    $tag = [Text.Encoding]::ASCII.GetString([byte[]]$bytes[2..(1 + $tagLen)])
    $value = if ($bytes.Count -gt 2 + $tagLen) { [Text.Encoding]::ASCII.GetString([byte[]]$bytes[(2 + $tagLen)..($bytes.Count - 1)]) } else { '' }
    return [pscustomobject]@{ Tag = $tag.ToLowerInvariant(); Value = $value }
  }
  $parts = $Data -split '\s+', 3
  [pscustomobject]@{ Tag = $parts[1].ToLowerInvariant(); Value = $parts[2].Trim('"') }
}

$failed = 0
function Report([bool] $ok, [string] $label, [string] $detail) {
  $mark = if ($ok) { 'OK    ' } else { 'ERRORE' }
  Write-Host ("[{0}] {1} - {2}" -f $mark, $label, $detail)
  if (-not $ok) { $script:failed++ }
}

# 1) Apex A records
$a = Get-Dns -Name $Domain -Type 'A'
$missing = @($expectedA | Where-Object { $_ -notin $a })
$extra = @($a | Where-Object { $_ -notin $expectedA })
Report ($missing.Count -eq 0 -and $extra.Count -eq 0) "$Domain A" ("trovati: {0}; mancanti: {1}; in più: {2}" -f ($a -join ', '), ($missing -join ', '), ($extra -join ', '))

# 2) www CNAME
$expectedCname = "$GitHubUser.github.io".ToLowerInvariant()
$c = Get-Dns -Name "www.$Domain" -Type 'CNAME'
$cOk = @($c | Where-Object { $_.ToLowerInvariant() -eq $expectedCname }).Count -ge 1
Report $cOk "www.$Domain CNAME" ("atteso: {0}; trovato: {1}" -f $expectedCname, ($c -join ', '))

# 3) Apex AAAA records: optional, but if present they must be exactly GitHub's (extra ones block the certificate).
$aaaa = @(Get-Dns -Name $Domain -Type 'AAAA' | ForEach-Object { $_.ToLowerInvariant() })
if ($aaaa.Count -eq 0) {
  Report $true "$Domain AAAA" 'nessuno (facoltativi: bastano i record A)'
} else {
  $missing6 = @($expectedAAAA | Where-Object { $_ -notin $aaaa })
  $extra6 = @($aaaa | Where-Object { $_ -notin $expectedAAAA })
  Report ($missing6.Count -eq 0 -and $extra6.Count -eq 0) "$Domain AAAA" ("trovati: {0}; mancanti: {1}; in più: {2}" -f ($aaaa -join ', '), ($missing6 -join ', '), ($extra6 -join ', '))
}

# 4) CAA: none at all is fine; if any 'issue' record exists, one must allow letsencrypt.org (GitHub's CA).
foreach ($name in @($Domain, "www.$Domain")) {
  $caa = @(Get-Dns -Name $name -Type 'CAA' | ForEach-Object { ConvertFrom-Caa $_ })
  $issue = @($caa | Where-Object { $_.Tag -eq 'issue' })
  if ($issue.Count -eq 0) {
    Report $true "$name CAA" ("nessun vincolo 'issue' ({0} record CAA)" -f $caa.Count)
  } else {
    $le = @($issue | Where-Object { $_.Value -match '^\s*letsencrypt\.org\s*(;|$)' }).Count -ge 1
    Report $le "$name CAA" ("issue: {0}; serve letsencrypt.org" -f (($issue | ForEach-Object { $_.Value }) -join ', '))
  }
}

if ($failed -gt 0) {
  Write-Host "`n$failed controllo/i falliti. La propagazione DNS può richiedere da pochi minuti ad alcune ore: riprova più tardi."
  exit 1
}
Write-Host "`nDNS corretto."
exit 0
