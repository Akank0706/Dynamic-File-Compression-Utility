# DFC Architecture documentation & Technical Specs

This document defines the system topology, mathematical calculations, and algorithms backing the **Dynamic File Compression Utility** (DFC).

---

## 1. System Block Diagram
The pipeline operates on content-aware feedback loops, computing signals from file bytes and mapping them to specific strategies:

```
          ┌───────────────────────────┐
          │     Target Input File     │
          └─────────────┬─────────────┘
                        │
                        ▼
          ┌───────────────────────────┐
          │      Heuristic Detector   │◄── Reads Magic Signatures
          └─────────────┬─────────────┘◄── Shannon Entropy H(X) Check
                        │
                        ▼
          ┌───────────────────────────┐
          │     Strategy Selection    ├──► Generates Plan dataclass
          └─────────────┬─────────────┘    (Codec quality, chunks, mode)
                        │
                        ▼
          ┌───────────────────────────┐
          │    Streaming Compressor   ├──► zstd / brotli / gzip
          └─────────────┬─────────────┘    Memory-safe (Chunked I/O)
                        │
                        ▼
          ┌───────────────────────────┐
          │   Verification / Audit    ├──► Checksum Verification (SHA-256)
          └─────────────┬─────────────┘    Autosar Manifest (.dfc.json)
                        │
                        ▼
          ┌───────────────────────────┐
          │     Outputs & Dashboard   ├──► outputs/report.html
          └───────────────────────────┘
```

---

## 2. Plan Dataclass Field Reference

The dynamic strategy block chooses parameters encapsulated into the `Plan` structures:

| Field Name | Type | Purpose | Default Strategy Mapping |
| :--- | :--- | :--- | :--- |
| `codec` | `str` | Name of compression algorithm in play | `"zstd"`, `"brotli"`, `"gzip"`, `"bz2"`, `"lzma"`, or `"store"` |
| `level` | `int` | Intrinsic compression quality slider | High level for logs/texts, balanced levels for bin |
| `chunk` | `int` | Stream chunk sizing profile (bytes) | 1MB (fast/balance), 4MB (aggressive text) |
| `threads` | `int` | Thread pool worker counts (0 for auto) | 0 (optimized by OS scheduler) |
| `store` | `bool` | Bypass zip logic entirely if set | `True` for already-dense files (PNG, JPEG, PDF) |
| `dict_id` | `str` | Name indicator of custom zstd dictionary | `None` when running raw files |
| `reason` | `str` | Detailed textual log of why strategy was matched | Descriptive summary shown on dashboard reports |

---

## 3. Lossless Codec Matrix

Comparison chart for lossy vs lossless decisions under standard operations:

| Codec | Best Target content | Compression Speed | Decompression Speed | Space Sizing Ratio | Standard Library? | No-install fallback? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **zstd** | Logs, JSON, CSV | **Very Fast** | **Extremely Fast** | **Very Good** | No | Yes (falls back to gzip) |
| **brotli** | Web Assets (JS, HTML) | Medium | Very Fast | **Excellent** | No | Yes (falls back to xz/lzma) |
| **gzip** | Standard general-purpose | Fast | Fast | Good | **Yes** | Built-in |
| **bz2** | Archival logs, long strings | Slow | Slow | Good | **Yes** | Built-in |
| **lzma/xz** | Archival blobs, cold backup | Extremely Slow | Fast | **Best** | **Yes** | Built-in |
| **store** | Already-zipped (PNG, JPG) | Instant | Instant | None (1.0) | **Yes** | Built-in |

---

## 4. Mathematics & Formulas

### A. Shannon Entropy $H(X)$
Shannon entropy measures the uncertainty or randomness of the symbols:

$$H(X) = - \sum_{i=1}^{n} P(x_i) \log_2 P(x_i)$$

Where $P(x_i)$ represents the probability frequency of byte value $x_i$ appearing in the stream sample. High-entropy files (approaching $8.0$ bits per byte) are highly random and incompressible, whereas low entropy files ($<4.5$ bits) have highly predictable repetitions.

### B. Compression Ratio
The compression metric expresses the compressed size as a factor of original footprint:

$$\text{Ratio} = \frac{\text{bytes}_{\text{compressed}}}{\text{bytes}_{\text{original}}}$$

*Note: A smaller ratio represents better compression.*

### C. Space Savings %
Measures the percentage of file size reduction:

$$\text{Savings \%} = \left(1.0 - \text{Ratio}\right) \times 100\%$$

### D. Throughput Speed (MB/s)
Rate of processing bytes:

$$\text{Throughput} = \frac{\text{Bytes}_{\text{original}} / \left(1024 \times 1024\right)}{\text{Elapsed Seconds}}$$

---

## 5. Software Complexity & Mechanics

| Operational Stage | Data Structures Used | Time Complexity | Space Complexity |
| :--- | :--- | :--- | :--- |
| **Type Fingerprinting** | Constant 16-byte Buffer | $O(1)$ | $O(1)$ |
| **Entropy Calculation** | Hash map frequency collection | $O(N_{\text{sample}})$ | $O(256)$ constant (256 byte keys) |
| **Strategy Heuristic** | Control branch mappings | $O(1)$ | $O(1)$ |
| **Streaming compression** | Fixed Buffer array chunks | $O(N_{\text{original}})$ | $O(\text{chunk Sizing})$ constant memory |
| **Sha-256 Cheksumming** | Streaming SHA-256 buffer | $O(N_{\text{original}})$ | $O(1)$ |
| **Verification audit** | Temp file IO match | $O(N_{\text{original}})$ | $O(\text{chunk Sizing})$ |
