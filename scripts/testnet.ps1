# Testnet only. Windows DPAPI binds the keystore passphrase to the current Windows profile.
param(
  [ValidateSet('init','deploy','demo','gas','preflight','verify')][string]$Action = 'preflight',
  [switch]$Write
)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$folder = Join-Path (Get-Location) '.local/bsc97'
$protected = Join-Path $folder 'test-only.dpapi'
if ($Write -and $Action -notin @('gas','deploy','demo')) { throw 'Writes are valid only on gas, deploy or demo.' }
if ($Action -eq 'init' -and !(Test-Path -LiteralPath $protected)) {
  if (Test-Path -LiteralPath $folder) { throw 'Existing test directory. Restore its matching passphrase.' }
  New-Item -ItemType Directory -Path $folder | Out-Null
  $bytes = New-Object byte[] 48
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  $rng.GetBytes($bytes)
  $rng.Dispose()
  $secret = ConvertTo-SecureString -String ([Convert]::ToBase64String($bytes)) -AsPlainText -Force
  [Array]::Clear($bytes,0,$bytes.Length)
  ConvertFrom-SecureString -SecureString $secret | Set-Content -Encoding ascii -LiteralPath $protected
}
$original = $env:TP_KEYSTORE_PASSWORD
try {
  if ($Action -eq 'init' -or $Write) {
    $secure = Get-Content -LiteralPath $protected | ConvertTo-SecureString
    $env:TP_KEYSTORE_PASSWORD = [System.Net.NetworkCredential]::new('', $secure).Password
  }
  if ($Action -eq 'init') { npm run deploy:bsc -- --init-test-wallets }
  elseif ($Write) { npm run "${Action}:bsc" -- --write }
  else { npm run "${Action}:bsc" }
  $code = $LASTEXITCODE
} finally {
  $env:TP_KEYSTORE_PASSWORD = $original
}
exit $code
