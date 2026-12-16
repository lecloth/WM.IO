# WM.IO hallway: the full-quality render, on this PC's GPU (Blender Cycles, OptiX), straight into the site.
# Run:  powershell -ExecutionPolicy Bypass -File ".\wmio-v3\tools\hall\render.ps1"   (from the repo folder)
# Safe to stop (Ctrl+C) and run again: frames already rendered are skipped.
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$site = (Resolve-Path (Join-Path $here '..\..')).Path
$bl = Get-ChildItem 'C:\Program Files\Blender Foundation' -Recurse -Filter blender.exe -ErrorAction SilentlyContinue |
      Sort-Object FullName -Descending | Select-Object -First 1
if (-not $bl) { Write-Host 'Blender not found in C:\Program Files\Blender Foundation. Install Blender 5.0 from blender.org, then run this again.'; exit 1 }
Write-Host "Blender: $($bl.FullName)"
$wide = Join-Path $site 'assets\walk'; $tall = Join-Path $site 'assets\walk-p'
$t0 = Get-Date
Write-Host "`n[1/2] Wide walk (desktop screens), 240 frames + the phones' light map..."
& $bl.FullName -b --factory-startup -P (Join-Path $here 'walk.py') -- $wide final 1
Write-Host "`n[2/2] Portrait walk (phones), 240 frames..."
& $bl.FullName -b --factory-startup -P (Join-Path $here 'walk.py') -- $tall final 1 portrait
New-Item -ItemType Directory -Force (Join-Path $site 'assets\hdri') | Out-Null
Copy-Item (Join-Path $wide 'hall_env.hdr') (Join-Path $site 'assets\hdri\hall_env.hdr') -Force
$n1 = (Get-ChildItem $wide -Filter 'f*.webp').Count; $n2 = (Get-ChildItem $tall -Filter 'f*.webp').Count
Write-Host "`nDONE in $([int]((Get-Date) - $t0).TotalMinutes) min | wide frames: $n1 | portrait frames: $n2 | light map: assets\hdri\hall_env.hdr"
