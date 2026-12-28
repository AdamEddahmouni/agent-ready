# AR-B06 clean-room qualification: copy only qualified files into an isolated
# directory, build offline with the pinned toolchain, and reproduce the corpus.
# No global installation, no system PATH change, no network, no API keys.
param(
    [string]$BloodHome = 'C:\Users\adame\Desktop\blood\local-tools',
    [string]$Destination = ''
)

$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$pkgRoot = Join-Path $repoRoot 'experimental/blood'
$corpus = Join-Path $repoRoot 'compatibility/assurance/v0'
if ($Destination -eq '') {
    $Destination = Join-Path $env:TEMP 'opencode/agent-ready-blood-cleanroom'
}
if (Test-Path $Destination) { Remove-Item -Recurse -Force $Destination }
$null = New-Item -ItemType Directory -Force $Destination

Copy-Item (Join-Path $pkgRoot 'package.blood') $Destination
Copy-Item (Join-Path $pkgRoot 'package.lock') $Destination
Copy-Item -Recurse (Join-Path $pkgRoot 'src') $Destination
Copy-Item -Recurse (Join-Path $pkgRoot 'tests') $Destination
Copy-Item -Recurse (Join-Path $pkgRoot 'scripts') $Destination
$null = New-Item -ItemType Directory -Force (Join-Path $Destination 'dist')
Copy-Item (Join-Path $pkgRoot 'dist/agent-ready-blood.exe') (Join-Path $Destination 'dist')

$envPath = Join-Path $BloodHome 'env.ps1'
if (-not (Test-Path $envPath)) { throw "Blood toolchain activator not found: $envPath" }
. $envPath

$steps = [ordered]@{}
Push-Location $Destination
try {
    blood check --offline | Out-Null
    $steps.'check' = $LASTEXITCODE
    blood test --offline | Out-Null
    $steps.'test' = $LASTEXITCODE
    blood lint | Out-Null
    $steps.'lint' = $LASTEXITCODE
    blood build --offline -o dist/agent-ready-blood.exe | Out-Null
    $steps.'build' = $LASTEXITCODE
} finally {
    Pop-Location
}

$bin = Join-Path $Destination 'dist/agent-ready-blood.exe'
$doctor = (& $bin doctor | Out-String).Trim()
$steps.'doctor' = $LASTEXITCODE
$probe = (& $bin probe | Out-String).Trim()
$steps.'probe' = $LASTEXITCODE

$vectorOut = Join-Path $Destination 'normalized-vector.txt'
cmd /c "`"$bin`" normalize < `"$corpus\canonical-vector.ndjson`" > `"$vectorOut`"" | Out-Null
$steps.'normalize' = $LASTEXITCODE
$normHash = (Get-FileHash $vectorOut -Algorithm SHA256).Hash.ToLowerInvariant()
$firstNormalized = (Get-Content $vectorOut -TotalCount 1).Trim()
$normalizeDigest = if ($firstNormalized -match '^(sha256:[0-9a-f]{64}) ') { $Matches[1] } else { '' }

$bundle = Join-Path $Destination 'reproduced-bundle'
$receipt = Join-Path $Destination 'reproduced-receipt.json'
$recordOut = (& $bin record demo --output $bundle | Out-String).Trim()
$steps.'record_demo' = $LASTEXITCODE
$inspect = (& $bin bundle inspect $bundle | Out-String).Trim()
$steps.'bundle_inspect' = $LASTEXITCODE
$replay = (& $bin replay $bundle | Out-String).Trim()
$steps.'replay' = $LASTEXITCODE
$ErrorActionPreference = 'Continue'
$verifyRaw = (& $bin verify $bundle --receipt-out $receipt 2>&1)
$steps.'verify' = $LASTEXITCODE
$ErrorActionPreference = 'Stop'
$verifyOut = (($verifyRaw | Where-Object { "$_" -match '^\{' }) | Out-String).Trim()
$receiptOut = (& $bin receipt verify $receipt --bundle $bundle | Out-String).Trim()
$steps.'receipt_verify' = $LASTEXITCODE

$manifestBytes = [System.IO.File]::ReadAllBytes((Join-Path $bundle 'manifest.json'))
$manifestHash = ((($manifestBytes | ForEach-Object { $_.ToString('x2') }) -join ''))
$reproducedManifest = (Get-Content -Raw (Join-Path $bundle 'manifest.json')).Trim()
$expectedManifest = (Get-Content -Raw (Join-Path $corpus 'demo-bundle/manifest.json')).Trim()
$manifestMatches = $reproducedManifest -eq $expectedManifest

$canaryHits = @(rg -l 'SYNTHETIC_SECRET_CANARY_DO_NOT_PERSIST' $bundle).Count
$steps.'secret_canary_clean' = if ($canaryHits -eq 0) { 0 } else { 1 }

$hashes = @()
for ($i = 0; $i -lt 20; $i++) {
    $hashes += (& $bin replay $bundle | Out-String)
}
$distinct = @($hashes | Select-Object -Unique).Count
$steps.'replay_20x_determinism' = if ($distinct -eq 1) { 0 } else { 1 }

$expected = Get-Content -Raw (Join-Path $corpus 'expected-verdicts.json') | ConvertFrom-Json
$verdicts = [ordered]@{
    normalize_digest       = $normalizeDigest
    normalize_matches      = ($normalizeDigest -eq $expected.commands.normalize.digest)
    bundle_inspect         = $inspect
    replay                 = $replay
    replay_matches         = $replay.Contains($expected.commands.replay.replay_digest)
    verify                 = $verifyOut
    verify_matches         = $verifyOut.Contains($expected.commands.verify.outcomes_digest)
    receipt_verify         = $receiptOut
    receipt_matches        = ($receiptOut.Contains('"receipt_integrity":"PASS"') -and $receiptOut.Contains('"assurance_verdict":"INCONCLUSIVE"'))
    manifest_byte_exact    = $manifestMatches
    manifest_sha256        = $manifestHash
    binary_sha256          = ((Get-FileHash $bin -Algorithm SHA256).Hash.ToLowerInvariant())
    distinct_replay_outputs_20 = $distinct
    secret_canary_hits     = $canaryHits
    destination            = $Destination
    steps                  = $steps
}
$verdicts | ConvertTo-Json -Depth 5
$expectedExit = @{ verify = 3; receipt_verify = 3 }
$failed = @()
foreach ($entry in $steps.GetEnumerator()) {
    $want = 0
    if ($expectedExit.ContainsKey($entry.Key)) { $want = $expectedExit[$entry.Key] }
    if ($entry.Value -ne $want) { $failed += $entry.Key }
}
if ($failed.Count -gt 0 -or -not $verdicts.normalize_matches -or -not $verdicts.replay_matches -or -not $verdicts.verify_matches -or -not $verdicts.receipt_matches -or -not $verdicts.manifest_byte_exact) {
    throw "clean-room qualification failed"
}
