# Reproducible offline build gate for the experimental Blood-native core.
# Requires the workspace-local Blood 0.0.26 toolchain at $env:BLOOD_HOME
# (default: C:\Users\adame\Desktop\blood\local-tools).
param(
    [string]$BloodHome = 'C:\Users\adame\Desktop\blood\local-tools',
    [switch]$Release
)

$ErrorActionPreference = 'Stop'
$envPath = Join-Path $BloodHome 'env.ps1'
if (-not (Test-Path $envPath)) {
    throw "Blood toolchain activator not found: $envPath"
}
. $envPath

$pkgRoot = Split-Path -Parent $PSScriptRoot
Push-Location $pkgRoot
try {
    blood check --offline --read-only-store
    if ($LASTEXITCODE -ne 0) { throw "blood check failed ($LASTEXITCODE)" }
    blood test --offline --read-only-store
    if ($LASTEXITCODE -ne 0) { throw "blood test failed ($LASTEXITCODE)" }
    blood lint
    if ($LASTEXITCODE -ne 0) { throw "blood lint failed ($LASTEXITCODE)" }
    $out = Join-Path $pkgRoot 'dist/agent-ready-blood.exe'
    blood build --offline --read-only-store -o $out
    if ($LASTEXITCODE -ne 0) { throw "blood build failed ($LASTEXITCODE)" }
    & $out doctor
    if ($LASTEXITCODE -ne 0) { throw "doctor failed ($LASTEXITCODE)" }
    & $out probe
    if ($LASTEXITCODE -ne 0) { throw "probe failed ($LASTEXITCODE)" }
}
finally {
    Pop-Location
}
