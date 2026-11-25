<#
.SYNOPSIS
  Sync Satisfactory blueprints between this repo and the game's blueprint folder.

.DESCRIPTION
  Push (default): copies every .sbp + matching .sbpcfg from blueprints\library,
  blueprints\wip and blueprints\imported (any subfolder depth) flat into
  %LOCALAPPDATA%\FactoryGame\Saved\SaveGames\blueprints\<Session>\.
  Never deletes anything in the game folder.

  Pull: copies blueprints that exist in the game folder but nowhere in the repo
  into blueprints\wip\ so you can file them into library\ yourself.

.EXAMPLE
  .\sync-blueprints.ps1 -List
  .\sync-blueprints.ps1 -Session "MySession"
  .\sync-blueprints.ps1 -Session "MySession" -Pull
  .\sync-blueprints.ps1 -WhatIf
#>
[CmdletBinding(SupportsShouldProcess)]
param(
    [string]$Session,
    [switch]$Pull,
    [switch]$List
)

$ErrorActionPreference = 'Stop'

$repoBp   = Join-Path $PSScriptRoot '..\blueprints' | Resolve-Path
$gameRoot = Join-Path $env:LOCALAPPDATA 'FactoryGame\Saved\SaveGames\blueprints'
$sources  = 'library', 'wip', 'imported' | ForEach-Object { Join-Path $repoBp $_ }

if (-not (Test-Path $gameRoot)) {
    throw "Game blueprint folder not found: $gameRoot  (has the game been run and a blueprint saved?)"
}

$sessions = @(Get-ChildItem $gameRoot -Directory | Select-Object -ExpandProperty Name)

if ($List) {
    Write-Host "Session folders in $gameRoot :"
    $sessions | ForEach-Object { Write-Host "  $_" }
    return
}

if (-not $Session) {
    if ($sessions.Count -eq 1) {
        $Session = $sessions[0]
        Write-Host "Using only session folder: $Session"
    } else {
        Write-Host "Multiple (or no) session folders found. Pass -Session. Options:"
        $sessions | ForEach-Object { Write-Host "  $_" }
        exit 1
    }
}

$gameDir = Join-Path $gameRoot $Session
if (-not (Test-Path $gameDir)) {
    if ($Pull) { throw "Session folder not found: $gameDir" }
    if ($PSCmdlet.ShouldProcess($gameDir, 'Create session blueprint folder')) {
        New-Item -ItemType Directory -Path $gameDir | Out-Null
    }
}

# All blueprint data files in the repo, keyed by file name
$repoFiles = @(foreach ($src in $sources) {
    if (Test-Path $src) { Get-ChildItem $src -Recurse -File -Filter *.sbp }
})

if (-not $Pull) {
    # ---- PUSH: repo -> game ----
    $dupes = $repoFiles | Group-Object Name | Where-Object Count -gt 1
    if ($dupes) {
        Write-Warning "Same blueprint name in more than one repo folder (game folder is flat, last one wins):"
        $dupes | ForEach-Object { $_.Group.FullName | ForEach-Object { Write-Warning "  $_" } }
    }

    $count = 0
    foreach ($sbp in $repoFiles) {
        $cfg = [IO.Path]::ChangeExtension($sbp.FullName, '.sbpcfg')
        foreach ($f in @($sbp.FullName, $cfg)) {
            if (-not (Test-Path $f)) { Write-Warning "Missing pair file: $f"; continue }
            $dest = Join-Path $gameDir (Split-Path $f -Leaf)
            if ($PSCmdlet.ShouldProcess($dest, "Copy from $f")) {
                Copy-Item $f $dest -Force
            }
        }
        $count++
    }
    Write-Host "Pushed $count blueprint(s) to $gameDir"
}
else {
    # ---- PULL: game -> repo\wip (only blueprints the repo doesn't have) ----
    $known = @($repoFiles | Select-Object -ExpandProperty Name)
    $wip   = Join-Path $repoBp 'wip'
    $count = 0
    foreach ($sbp in Get-ChildItem $gameDir -File -Filter *.sbp) {
        if ($known -contains $sbp.Name) { continue }
        $cfg = [IO.Path]::ChangeExtension($sbp.FullName, '.sbpcfg')
        foreach ($f in @($sbp.FullName, $cfg)) {
            if (-not (Test-Path $f)) { continue }
            $dest = Join-Path $wip (Split-Path $f -Leaf)
            if ($PSCmdlet.ShouldProcess($dest, "Copy from $f")) {
                Copy-Item $f $dest
            }
        }
        Write-Host "  new: $($sbp.BaseName)"
        $count++
    }
    Write-Host "Pulled $count new blueprint(s) into $wip"
}
