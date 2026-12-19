# Copies the files to upload to a new Claude session into Downloads\cubemeet-uploadN,
# where N is one more than the highest existing number. Run it from anywhere:
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\prepare-upload.ps1
# It copies ONLY the five files a session needs: CLAUDE.md, the status file, the decisions file,
# RECOVERY.md and the NEWEST handoff. Design pictures, design readmes, PRD, ARCHITECTURE and
# ROADMAP are read on demand (the owner pastes a section or sends one picture when needed).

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
    'docs\RECOVERY.md'
  )) {
  $full = Join-Path $root $rel
  if (Test-Path -LiteralPath $full) { $files.Add($full) } else { Write-Host "MISSING: $rel" }
}

$handoffs = Get-ChildItem -LiteralPath (Join-Path $root 'docs\handoffs') -Filter 'handoff-*.md' |
  Sort-Object { [int]($_.BaseName -replace '\D', '') }
$newest = $handoffs | Select-Object -Last 1
if ($newest) { $files.Add($newest.FullName) } else { Write-Host 'MISSING: any handoff file' }

# Design pictures and readmes are NOT copied: the owner sends one picture when its screen is built.

foreach ($file in $files) { Copy-Item -LiteralPath $file -Destination $dest -Force }

Write-Host "Folder: $dest"
Write-Host "Newest handoff: $($newest.Name)"
Get-ChildItem -LiteralPath $dest | Select-Object -ExpandProperty Name
Write-Host "Files copied: $((Get-ChildItem -LiteralPath $dest).Count)"
