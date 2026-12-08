# Copies the files to upload to a new Claude session into Downloads\cubemeet-uploadN,
# where N is one more than the highest existing number. Run it from anywhere:
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\prepare-upload.ps1
# It takes the NEWEST handoff and EVERY design picture, readme and reference page in docs\design,
# so it never needs editing when a phase adds pictures.

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$downloads = Join-Path $env:USERPROFILE 'Downloads'

$max = 0
Get-ChildItem -LiteralPath $downloads -Directory -Filter 'cubemeet-upload*' | ForEach-Object {
  if ($_.Name -match '^cubemeet-upload(\d+)$') {
    $value = [int]$Matches[1]
    if ($value -gt $max) { $max = $value }
  }
}
$dest = Join-Path $downloads ('cubemeet-upload' + ($max + 1))
[IO.Directory]::CreateDirectory($dest) | Out-Null

$files = New-Object System.Collections.Generic.List[string]
foreach ($rel in @(
    'CLAUDE.md',
    'docs\IMPLEMENTATION_STATUS.md',
    'docs\DECISIONS_AND_OPEN_ITEMS.md',
    'docs\ROADMAP.md',
    'docs\ARCHITECTURE.md',
    'docs\RECOVERY.md',
    'docs\PRD.md'
  )) {
  $full = Join-Path $root $rel
  if (Test-Path -LiteralPath $full) { $files.Add($full) } else { Write-Host "MISSING: $rel" }
}

$handoffs = Get-ChildItem -LiteralPath (Join-Path $root 'docs\handoffs') -Filter 'handoff-*.md' |
  Sort-Object { [int]($_.BaseName -replace '\D', '') }
$newest = $handoffs | Select-Object -Last 1
if ($newest) { $files.Add($newest.FullName) } else { Write-Host 'MISSING: any handoff file' }

$designFolder = Join-Path $root 'docs\design'
if (Test-Path -LiteralPath $designFolder) {
  Get-ChildItem -LiteralPath $designFolder -File | Where-Object {
    $_.Extension -in '.png', '.html' -or $_.Name -like 'README-design-reference*.md'
  } | ForEach-Object { $files.Add($_.FullName) }
} else {
  Write-Host 'MISSING: docs\design'
}

foreach ($file in $files) { Copy-Item -LiteralPath $file -Destination $dest -Force }

Write-Host "Folder: $dest"
Write-Host "Newest handoff: $($newest.Name)"
Get-ChildItem -LiteralPath $dest | Select-Object -ExpandProperty Name
Write-Host "Files copied: $((Get-ChildItem -LiteralPath $dest).Count)"
