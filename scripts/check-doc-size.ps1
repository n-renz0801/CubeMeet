# Warns when an active doc is over its size cap (KB). Run before scripts\prepare-upload.ps1.
$root = Split-Path -Parent $PSScriptRoot
$caps = @(
  @{ Path = "CLAUDE.md"; Cap = 14 },
  @{ Path = "docs\IMPLEMENTATION_STATUS.md"; Cap = 6 },
  @{ Path = "docs\DECISIONS_AND_OPEN_ITEMS.md"; Cap = 28 },
  @{ Path = "docs\RECOVERY.md"; Cap = 4 }
)
$newest = Get-ChildItem (Join-Path $root "docs\handoffs") -Filter "handoff-*.md" |
  Sort-Object { [int]($_.BaseName -replace '\D', '') } -Descending | Select-Object -First 1
if ($newest) { $caps += @{ Path = "docs\handoffs\$($newest.Name)"; Cap = 4 } }
$total = 0
foreach ($c in $caps) {
  $file = Join-Path $root $c.Path
  $kb = [math]::Round((Get-Item $file).Length / 1KB, 1)
  $total += $kb
  if ($kb -gt $c.Cap) { Write-Host "OVER   $($c.Path): $kb KB (cap $($c.Cap) KB)" -ForegroundColor Red }
  else { Write-Host "ok     $($c.Path): $kb KB (cap $($c.Cap) KB)" -ForegroundColor Green }
}
Write-Host "Total: $total KB (about $([math]::Round($total * 1024 / 3.7 / 1000)) thousand tokens)"
