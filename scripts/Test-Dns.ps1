#!/usr/bin/env pwsh
<#
.SYNOPSIS
  Checks that each zone is served by Cloudflare's nameservers and, optionally, that a list of records survived the
  move (spec H1, criteria H1-1 and H1-11).
.DESCRIPTION
  Uses DNS-over-HTTPS so it works the same on Windows, Linux and macOS (Resolve-DnsName is Windows-only).
  -Expect points to a CSV with columns name,type,value (the records listed by the author for decision H1-D2):
  each must resolve to the same value. Exit code 0 = all good, 1 = at least one check failed.
.EXAMPLE
  ./scripts/Test-Dns.ps1 -Zones run-off-at-the-mouth.me,run-off-at-the-mouth.net,run-off-at-the-mouth.info
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory)] [string[]] $Zones,
  [string] $Expect
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# DNS RR type numbers, used to keep only the answers of the asked type (a resolver may add CNAME hops).
$rrType = @{ A = 1; NS = 2; CNAME = 5; MX = 15; TXT = 16; AAAA = 28; CAA = 257 }

function Get-Dns {
  param([string] $Name, [string] $Type)
  $uri = "https://cloudflare-dns.com/dns-query?name=$Name&type=$Type"
  $r = Invoke-RestMethod -Uri $uri -Headers @{ accept = 'application/dns-json' } -TimeoutSec 20
  if ($null -eq $r.PSObject.Properties['Answer']) { return @() }
  @($r.Answer | Where-Object { $_.type -eq $rrType[$Type] } | ForEach-Object { $_.data.TrimEnd('.').Trim('"') })
}

$failed = 0
function Report([bool] $ok, [string] $label, [string] $detail) {
  $mark = if ($ok) { 'OK    ' } else { 'ERRORE' }
  Write-Host ("[{0}] {1} - {2}" -f $mark, $label, $detail)
  if (-not $ok) { $script:failed++ }
}

# 1) Nameservers: a Worker custom domain and the redirect rules need the zone on Cloudflare (spec H1, sources).
foreach ($zone in $Zones) {
  $ns = @(Get-Dns -Name $zone -Type 'NS' | ForEach-Object { $_.ToLowerInvariant() })
  $cf = @($ns | Where-Object { $_ -like '*.ns.cloudflare.com' })
  Report ($ns.Count -gt 0 -and $cf.Count -eq $ns.Count) "$zone NS" ("trovati: {0}" -f ($ns -join ', '))
  # CAA is only listed: the set of certificate authorities Cloudflare uses was not verified in the session.
  $caa = @(Get-Dns -Name $zone -Type 'CAA')
  if ($caa.Count) { Write-Host ("[INFO  ] {0} CAA - {1} (da controllare a mano)" -f $zone, ($caa -join '; ')) }
}

# 2) Records the author asked to keep (H1-D2 / H1-11).
if ($Expect) {
  foreach ($row in Import-Csv -Path $Expect) {
    $got = @(Get-Dns -Name $row.name -Type $row.type.ToUpperInvariant())
    $ok = @($got | Where-Object { $_ -eq $row.value }).Count -ge 1
    Report $ok ("{0} {1}" -f $row.name, $row.type) ("atteso: {0}; trovato: {1}" -f $row.value, ($got -join ', '))
  }
}

if ($failed -gt 0) {
  Write-Host "`n$failed controllo/i falliti. Il cambio dei nameserver può richiedere fino a 48 ore: riprova più tardi."
  exit 1
}
Write-Host "`nDNS corretto."
exit 0
