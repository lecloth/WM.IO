# WM.IO, the street: the real render, on this PC's graphics card (Blender Cycles), straight into the site.
#   powershell -ExecutionPolicy Bypass -File ".\tools\street\render.ps1" -Test     six pictures and what the cats do, to check everything
#   powershell -ExecutionPolicy Bypass -File ".\tools\street\render.ps1"           all of them, into assets\street
# Safe to stop (Ctrl+C) and run again: finished pictures are kept and skipped.
param([switch]$Test)
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$site = (Resolve-Path (Join-Path $here '..\..')).Path
$bl = $null
foreach ($root in @('C:\Program Files\Blender Foundation', (Join-Path $env:LOCALAPPDATA 'Programs\Blender Foundation'), 'C:\Program Files (x86)\Steam\steamapps\common\Blender')) {
  if (Test-Path $root) { $bl = Get-ChildItem $root -Recurse -Filter blender.exe -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1 }
  if ($bl) { break } }
if (-not $bl) { Write-Host 'BLENDER NOT FOUND on this PC. Nothing was rendered.'; exit 1 }
Write-Host "Blender: $($bl.FullName)  ($($bl.VersionInfo.ProductVersion))"
$out = if ($Test) { Join-Path $site '_incoming\street-test' } else { Join-Path $site 'assets\street' }
$what = if ($Test) { 'test' } else { 'full' }
New-Item -ItemType Directory -Force $out | Out-Null
$env:MASTER = if ($Test) { Join-Path $out 'master' } else { Join-Path $site '_incoming\street-master' }      # the big originals stay on this PC, outside git
# Windows must not fall asleep half-way: ask it to stay awake for as long as this runs (no setting is changed)
try { $k = Add-Type -PassThru -Name Awake -Namespace WMIO -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint f);'; [void]$k::SetThreadExecutionState([uint32]2147483649) } catch {}
$t0 = Get-Date
$ErrorActionPreference = 'Continue'
& $bl.FullName -b --factory-startup -P (Join-Path $here 'street.py') -- $out final $what 2>&1 | ForEach-Object { "$_" } | Where-Object { $_ -match '^(FRAME|RENDERING ON|NO GPU|pieces|DONE)|Error:|Traceback|File "' } | ForEach-Object { Write-Host $_ }
# the strips for upright phones, cut from the big originals (assets\street-phone)
if (-not $Test) { & $bl.FullName -b --factory-startup -P (Join-Path $here 'phone.py') 2>&1 | ForEach-Object { "$_" } | Where-Object { $_ -match '^DONE|Error:|Traceback|File "' } | ForEach-Object { Write-Host $_ } }
$n = (Get-ChildItem $out -Filter 'f*.webp' | Where-Object { $_.Name -match '^f\d{4}\.webp$' })
$mb = [math]::Round((($n | Measure-Object Length -Sum).Sum) / 1MB, 1)
Write-Host "`nFINISHED: $($n.Count) pictures, $mb MB, $([math]::Round(((Get-Date) - $t0).TotalMinutes, 1)) minutes, in $out"
