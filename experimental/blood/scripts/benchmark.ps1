# AR-B06 / roadmap §14 resource benchmark for the experimental native core.
# Measures normalize latency percentiles, bytes/event, bundle sizes, and inspect/replay time.
# Single-host sample, not a performance guarantee; no network, no API keys.
param(
    [int]$Chunks = 10,
    [int]$EventsPerChunk = 10000,
    [string]$Binary = ''
)

$ErrorActionPreference = 'Stop'
$pkgRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
if ($Binary -eq '') { $Binary = Join-Path $pkgRoot 'dist/agent-ready-blood.exe' }
if (-not (Test-Path $Binary)) { throw "native binary not found: $Binary" }
$Binary = (Resolve-Path $Binary).Path

$work = Join-Path $env:TEMP 'opencode/blood-benchmark'
if (Test-Path $work) { Remove-Item -Recurse -Force $work }
$null = New-Item -ItemType Directory -Force $work

$inputFile = Join-Path $work 'input.ndjson'
$writer = [System.IO.StreamWriter]::new($inputFile, $false, [System.Text.UTF8Encoding]::new($false))
for ($i = 1; $i -le ($Chunks * $EventsPerChunk); $i++) {
    $writer.Write('{"schema":"agent-ready.event/0.1","session_id":"S-bench","event_id":"E-' + $i + '","sequence":' + $i + ',"source_sequence":' + $i + ',"actor_id":"agent:bench","observer_id":"adapter:bench@0.1","kind":"check.result","causes":[],"logical_time":' + ($i - 1) + ',"observed_time":null,"origin":"imported","redaction":"metadata-only","payload":{"check_id":"bench","verifier_id":"fixture-oracle@0.1","outcome":"PASS","subject_digest":"sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}}' + "`n")
}
$writer.Dispose()

$allLines = [System.IO.File]::ReadAllLines($inputFile)
$perEventMs = @()
$outputBytes = 0L
for ($c = 0; $c -lt $Chunks; $c++) {
    $chunkFile = Join-Path $work "chunk-$c.ndjson"
    $outFile = Join-Path $work "chunk-$c.out"
    [System.IO.File]::WriteAllLines($chunkFile, $allLines[($c * $EventsPerChunk)..(($c + 1) * $EventsPerChunk - 1)], [System.Text.UTF8Encoding]::new($false))
    $t = Measure-Command { $null = & cmd /c "`"$Binary`" normalize < `"$chunkFile`" > `"$outFile`"" }
    $perEventMs += $t.TotalMilliseconds / $EventsPerChunk
    $outputBytes += (Get-Item $outFile).Length
}

$sorted = @($perEventMs | Sort-Object)
$p50 = $sorted[[int][Math]::Floor(0.5 * ($sorted.Count - 1))]
$p95 = $sorted[[int][Math]::Floor(0.95 * ($sorted.Count - 1))]
$inputBytes = (Get-Item $inputFile).Length
$totalEvents = $Chunks * $EventsPerChunk

$bundle = Join-Path $work 'bundle'
$null = & $Binary record demo --output $bundle
$recordMs = (Measure-Command { $null = & $Binary record demo --output (Join-Path $work 'bundle-timed') --force }).TotalMilliseconds
$inspectMs = (Measure-Command { $null = & $Binary bundle inspect $bundle }).TotalMilliseconds
$replayMs = (Measure-Command { $null = & $Binary replay $bundle }).TotalMilliseconds
$bundleBytes = (Get-ChildItem -Recurse -File $bundle | Measure-Object Length -Sum).Sum

$result = [ordered]@{
    schema = 'agent-ready.assurance-perf/0'
    host = "$env:OS $([System.Environment]::OSVersion.Version) $([System.Runtime.InteropServices.RuntimeInformation]::ProcessArchitecture)"
    binary = $Binary
    compiler = 'blood 0.0.26 (#2be6ca2d, std-store-0.0.26-99ce75448415)'
    normalize = [ordered]@{
        events = $totalEvents
        chunks = $Chunks
        events_per_chunk = $EventsPerChunk
        p50_ms_per_event = [Math]::Round($p50, 5)
        p95_ms_per_event = [Math]::Round($p95, 5)
        input_bytes_per_event = [Math]::Round($inputBytes / $totalEvents, 2)
        output_bytes_per_event = [Math]::Round($outputBytes / $totalEvents, 2)
        total_output_bytes = $outputBytes
    }
    bundle_metadata_only = [ordered]@{
        events = 12
        blobs = 12
        total_bytes = $bundleBytes
        bytes_per_event = [Math]::Round($bundleBytes / 12, 2)
        record_ms_including_process_start = [Math]::Round($recordMs, 1)
        inspect_ms_including_process_start = [Math]::Round($inspectMs, 1)
        replay_ms_including_process_start = [Math]::Round($replayMs, 1)
    }
    caveats = @(
        'Single host sample; not a performance guarantee.'
        'Timings include process startup and cmd.exe redirection overhead.'
        'Streaming normalize reads all stdin up to the 64 MiB byte cap and buffers 256 canonical lines per stdout write.'
        'Capture levels 1-4, bounded payload mode, and live adapters are not implemented; no overhead comparison across capture modes yet.'
    )
}
$result | ConvertTo-Json -Depth 5
