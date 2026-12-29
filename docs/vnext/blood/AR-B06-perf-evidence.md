# AR-B06 / roadmap §14 — measured resource profile (single host)

Measured with `experimental/blood/scripts/benchmark.ps1` on Windows_NT 10.0.26300.0 X64, Blood `0.0.26 (#2be6ca2d, std-store-0.0.26-99ce75448415)`, isolated LLVM 23.1.7. Results are a single-host sample, not a performance guarantee; timings include process startup and `cmd.exe` redirection overhead. Machine-readable output: [AR-B06-perf-measurements.json](AR-B06-perf-measurements.json).

## Normalize (canonical NDJSON streaming, 100,000 events in 10 × 10,000 chunks)

| Metric                |     Measured |
| --------------------- | -----------: |
| Events / chunks       | 100,000 / 10 |
| p50 per-event latency |   0.01242 ms |
| p95 per-event latency |   0.02147 ms |
| Input bytes / event   |       476.56 |
| Output bytes / event  |       548.56 |
| Total output bytes    |   54,855,575 |

Streaming reads stdin up to a 64 MiB byte cap and writes up to 256 canonical lines per stdout write. Separate 100k-event stress run (`stress.ps1 -Events 100000`): exit 0, 100,000/100,000 lines, sampled peak working set 50.45 MB, 7,465 ms end-to-end including PowerShell input generation.

## Metadata-only sealed bundle (12 events, 12 CAS blobs)

| Metric                                 |          Measured |
| -------------------------------------- | ----------------: |
| Total bundle bytes / bytes per event   | 12,303 / 1,025.25 |
| `record demo` (incl. process start)    |           96.2 ms |
| `bundle inspect` (incl. process start) |           30.4 ms |
| `replay` (incl. process start)         |           26.6 ms |

## Honest limitations

Capture levels 1–4, bounded-payload mode, and live adapters are not implemented, so mode-overhead comparisons (capture disabled vs metadata-only vs bounded payload) cannot yet be reported. Cross-host, compiler-upgrade, and p99/long-tail comparisons remain unverified.
