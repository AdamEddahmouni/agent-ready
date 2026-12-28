# Agent-Ready Assurance Compatibility Corpus v0

Language-independent golden vectors for `agent-ready.event/0.1`, `agent-ready.bundle/0.1`, `agent-ready.replay/0.1`, and `agent-ready.receipt/0.1`. External implementations can test conformance without importing Blood internals or contacting network services.

See [manifest.json](manifest.json) for pins and expected digests, and [expected-verdicts.json](expected-verdicts.json) for the expected probe/replay/verification verdicts. `demo-bundle/` is a byte-exact sealed synthetic bundle, including hash-linked NDJSON, content-addressed payload blobs, and a canonical manifest. `canonical-vector.ndjson` + `expected-canonical.json` pin canonical encoding and SHA-256 digest.

All fixtures are synthetic capture-level-0 evidence; no real agent, secret, or live service data is included.
