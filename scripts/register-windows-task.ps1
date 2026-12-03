param(
  [string]$Time = '08:00',
  [string]$TaskName = 'PokecaSeesaaAutoPost'
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$rootDir = Split-Path -Parent $PSScriptRoot
$runnerPath = Join-Path $PSScriptRoot 'run-local-autopost.ps1'

if (-not (Test-Path $runnerPath)) {
  throw "Runner script not found: $runnerPath"
}

$argString = "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$runnerPath`" -NoPause"
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument $argString -WorkingDirectory $rootDir
$trigger = New-ScheduledTaskTrigger -Daily -At $Time
$settings = New-ScheduledTaskSettingsSet `
  -StartWhenAvailable `
  -AllowStartIfOnBatteries `
  -DontStopIfGoingOnBatteries `
  -ExecutionTimeLimit (New-TimeSpan -Minutes 20)

$currentUser = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$principal = New-ScheduledTaskPrincipal -UserId $currentUser -LogonType Interactive -RunLevel Limited

Register-ScheduledTask `
  -TaskName $TaskName `
  -Action $action `
  -Trigger $trigger `
  -Settings $settings `
  -Principal $principal `
  -Description "Daily Pokeca financial asset blog auto-post to syoshinsya2525.seesaa.net ($Time JST)" `
  -Force | Out-Null

$task = Get-ScheduledTask -TaskName $TaskName
Write-Host "Registered Task : $($task.TaskName)"
Write-Host "State           : $($task.State)"
Write-Host "Daily Time      : $Time"
Write-Host "Runner          : $runnerPath"
