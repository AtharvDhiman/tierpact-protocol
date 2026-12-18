# Safe by default. The public transaction sequence requires -Write.
param([switch]$Write)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)

function Invoke-TierPactPhase([string]$Action, [bool]$Broadcast = $false) {
  & "$PSScriptRoot/testnet.ps1" $Action -Write:$Broadcast
  if ($LASTEXITCODE -ne 0) {
    Write-Output "Stopped at $Action. Review the status before resuming."
    exit $LASTEXITCODE
  }
}

Invoke-TierPactPhase 'gas' $Write.IsPresent
Invoke-TierPactPhase 'preflight'
if (!$Write) {
  Write-Output 'Read-only checks passed. Use -Write only for the dedicated chain-97 demonstration.'
  exit 0
}
Invoke-TierPactPhase 'deploy' $true
Invoke-TierPactPhase 'demo' $true
Invoke-TierPactPhase 'verify'
npm run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run build:github
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run test:github
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Output 'Deployment verification and builds complete. No website or post was published.'
