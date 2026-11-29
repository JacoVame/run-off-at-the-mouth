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

# Official GitHub Pages apex addresses (IPv4).
$expectedA = @('185.199.108.153', '185.199.109.153', '185.199.110.153', '185.199.111.153')

function Get-Dns {
  param([string] $Name, [string] $Type)
  $uri = "https://cloudflare-dns.com/dns-query?name=$Name&type=$Type"
  $r = Invoke-RestMethod -Uri $uri -Headers @{ accept = 'application/dns-json' } -TimeoutSec 20
  if ($null -eq $r.PSObject.Properties['Answer']) { return @() }
  @($r.Answer | ForEach-Object { $_.data.TrimEnd('.') })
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

if ($failed -gt 0) {
  Write-Host "`n$failed controllo/i falliti. La propagazione DNS può richiedere da pochi minuti ad alcune ore: riprova più tardi."
  exit 1
}
Write-Host "`nDNS corretto."
exit 0
