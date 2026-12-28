# AR-B02 bounded streaming stress measurement for the experimental native core.
# Generates 100,000 synthetic NDJSON events and normalizes them through the built binary.
param(
    [int]$Events = 100000,
    [string]$Binary = ''
)

$ErrorActionPreference = 'Stop'
$pkgRoot = Split-Path -Parent $PSScriptRoot
if ($Binary -eq '') { $Binary = Join-Path $pkgRoot 'dist/agent-ready-blood.exe' }
if (-not (Test-Path $Binary)) { throw "native binary not found: $Binary" }

$work = Join-Path $env:TEMP 'opencode/blood-stress'
New-Item -ItemType Directory -Force -Path $work | Out-Null
$inFile = Join-Path $work 'input.ndjson'
$outFile = Join-Path $work 'output.ndjson'

# Single-line event template; sequence and logical_time vary deterministically.
$writer = [System.IO.StreamWriter]::new($inFile, $false, [System.Text.UTF8Encoding]::new($false))
for ($i = 1; $i -le $Events; $i++) {
    $writer.Write('{"schema":"agent-ready.event/0.1","session_id":"S-stress","event_id":"E-' + $i + '","sequence":' + $i + ',"source_sequence":' + $i + ',"actor_id":"agent:stress","observer_id":"adapter:stress@0.1","kind":"check.result","causes":[],"logical_time":' + ($i - 1) + ',"observed_time":null,"origin":"imported","redaction":"metadata-only","payload":{"check_id":"stress","verifier_id":"fixture@0.1","outcome":"PASS","subject_digest":"sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}}' + "`n")
}
$writer.Dispose()

$psi = [System.Diagnostics.ProcessStartInfo]::new()
$psi.FileName = $Binary
$psi.Arguments = 'normalize'
$psi.RedirectStandardInput = $true
$psi.RedirectStandardOutput = $true
$psi.RedirectStandardError = $true
$psi.UseShellExecute = $false
$sw = [System.Diagnostics.Stopwatch]::StartNew()
$proc = [System.Diagnostics.Process]::Start($psi)
$outWriter = [System.IO.StreamWriter]::new($outFile, $false, [System.Text.UTF8Encoding]::new($false))
$inputLines = [System.IO.File]::ReadLines($inFile)
$sampledPeak = 0L
$countWritten = 0
foreach ($line in $inputLines) {
    $proc.StandardInput.WriteLine($line)
    $countWritten++
    if (($countWritten % 2000) -eq 0) {
        $proc.Refresh()
        $ws = $proc.WorkingSet64
        if ($ws -gt $sampledPeak) { $sampledPeak = $ws }
    }
}
$proc.StandardInput.Close()
$outTask = $proc.StandardOutput.ReadToEndAsync()
$errTask = $proc.StandardError.ReadToEndAsync()
$outWriter.Write($outTask.GetAwaiter().GetResult())
$outWriter.Dispose()
$stderr = $errTask.GetAwaiter().GetResult()
$proc.WaitForExit()
$proc.Refresh()
$sw.Stop()
$peakMb = [Math]::Round([Math]::Max($sampledPeak, [Math]::Max($proc.PeakWorkingSet64, $proc.WorkingSet64)) / 1MB, 2)
$exitCode = $proc.ExitCode

$outLines = 0
$reader = [System.IO.StreamReader]::new($outFile)
while (($null -ne $reader.ReadLine())) { $outLines++ }
$reader.Dispose()

$result = [ordered]@{
    events_requested = $Events
    exit_code        = $exitCode
    output_lines     = $outLines
    input_bytes      = (Get-Item $inFile).Length
    output_bytes     = (Get-Item $outFile).Length
    elapsed_ms       = $sw.ElapsedMilliseconds
    peak_working_set_mb = $peakMb
    stderr           = $stderr.Trim()
    host             = "$env:OS $([System.Environment]::OSVersion.Version) $([System.Runtime.InteropServices.RuntimeInformation]::ProcessArchitecture)"
    binary           = $Binary
}
$result | ConvertTo-Json -Depth 3
if ($exitCode -ne 0 -or $outLines -ne $Events) { throw "stress run failed: exit=$exitCode lines=$outLines" }
