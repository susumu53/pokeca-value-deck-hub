param(
  [switch]$SkipSync,
  [switch]$Draft,
  [switch]$DryRun,
  [string]$Type = 'auto',
  [switch]$NoPause
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

$rootDir = Split-Path -Parent $PSScriptRoot
Set-Location $rootDir

$logsDir = Join-Path $rootDir 'logs'
if (-not (Test-Path $logsDir)) {
  New-Item -ItemType Directory -Path $logsDir | Out-Null
}

$dateStr = Get-Date -Format 'yyyy-MM-dd'
$logPath = Join-Path $logsDir "autopost-$dateStr.log"

$exitCode = 0
try {
  "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] === Pokeca Livedoor Local AutoPost Start ===" | Tee-Object -FilePath $logPath -Append

  $envFile = Join-Path $rootDir '.env.local'
  if (-not $DryRun) {
    if (-not (Test-Path $envFile)) {
      throw ".env.local が見つかりません。LIVEDOOR_ID / LIVEDOOR_API_KEY を設定してください。"
    }
    $hasId = $false
    $hasKey = $false
    foreach ($line in Get-Content $envFile -Encoding UTF8) {
      if ($line -match '^LIVEDOOR_ID=(.+)$' -and -not [string]::IsNullOrWhiteSpace($matches[1])) {
        $hasId = $true
      }
      if ($line -match '^LIVEDOOR_API_KEY=(.+)$' -and -not [string]::IsNullOrWhiteSpace($matches[1])) {
        $hasKey = $true
      }
    }
    if (-not $hasId -or -not $hasKey) {
      throw ".env.local に LIVEDOOR_ID または LIVEDOOR_API_KEY が未設定です。"
    }
  }

  $cliArgs = @('tsx', 'scripts/blog-publish.ts', "--type=$Type")
  if (-not $SkipSync) {
    $cliArgs += '--sync'
  }
  if ($Draft) {
    $cliArgs += '--draft'
  }
  if ($DryRun) {
    $cliArgs += '--dry-run'
  }

  $prevErrAction = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  & npx.cmd @cliArgs 2>&1 | Tee-Object -FilePath $logPath -Append
  $exitCode = $LASTEXITCODE
  $ErrorActionPreference = $prevErrAction

  if ($exitCode -ne 0) {
    throw "blog-publish.ts が終了コード $exitCode で終了しました。"
  }

  "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] === AutoPost Finished Successfully ===" | Tee-Object -FilePath $logPath -Append
} catch {
  $msg = $_.Exception.Message
  "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] [ERROR] $msg" | Tee-Object -FilePath $logPath -Append
  if ($exitCode -eq 0) { $exitCode = 1 }
}

if (-not $NoPause) {
  Write-Host ''
  Read-Host 'Enterキーを押すと終了します'
}

exit $exitCode
