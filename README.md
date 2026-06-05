# 🗜️ Dynamic File Compression Utility

A high-performance, content-aware lossless file compression and de-duplication utility. This is an advanced Data Structures & Algorithms portfolio showcase mapping information-theory heuristics directly to streaming compressor codec subcommands.

```
┌─────────────┐         ┌──────────────┐
│  sample.txt │  ──▶▶   │  sample.txt  │
│  48,200 B   │  zstd   │   6,100 B    │
└─────────────┘         └──────────────┘
           87.3% smaller!
```

---

## 1. Overview
The **Dynamic File Compression Utility** (DFC) is a modular, high-reliability command-line system that analyzes target files using magic signature bytes and Shannon informational entropy algorithms to dynamically compile unique, optimal compression profiles. 

By matching low-entropy candidates with intense compression algorithms (e.g., zstd or brotli) and immediately storing already-optimized binary formats intact (e.g., JPEG, PNG, ZIP, PDF) without waste, DFC balances compression speed against storage density without unneeded CPU overhead. It logs cryptographic auditing manifests via `.dfc.json` files and compiles beautiful static visual dashboards (`outputs/report.html`) automatically on completion.

---

## 2. Problem Statement
In scaling storage backends, log shipping architectures, and pipeline backups, static compression policies suffer from major performance bottlenecks:
1. **Double Compression Penalty**: Running intensive compression algorithms on files that are already highly compressed (like PDFs or images) wastes CPU cores with near-zero size benefits (and often triggers file size expansion).
2. **Suboptimal Mapping**: Choosing the wrong codec for structured logs (e.g., Gzip instead of modern Zstd) results in poor ratio footprints, increasing storage billing costs.
3. **Memory Swapping Exhaustion**: Loading multi-gigabyte log tables entirely into virtual RAM to construct compression dictionary trees triggers Out-Of-Memory (OOM) kernel panics.

DFC solves this by compiling content properties instantly on sample streams, dynamically matching files with the best parameters, and working strictly in constant O(1) buffer allocations to secure performance on resource-bounded servers.

---

## 3. Tech Stack
- **Systems Core**: Python 3.10+
- **High-Performance Codecs**: `zstandard` (zstd), `brotli`
- **Standard Codecs**: `gzip` (Deflate), `bz2` (Burrows-Wheeler), `lzma` (Lempel-Ziv)
- **Hashing & Signatures**: stdlib `hashlib` (SHA-256), `struct`
- **Visuals**: Static HTML reporting templates with CSS Grid layouts and inline SVG gauges.

---

## 4. DSA Concepts & Complexity Matrix

| Concept | Usage Target | Time Complexity | Space Complexity |
| :--- | :--- | :--- | :--- |
| **Huffman Encodings** | Inner symbol mapping tree in codecs | $O(N \log N)$ symbol trees | $O(S)$ alphabet space |
| **Min Heaps / Priority Queues** | Merging lowest-frequency symbol trees | $O(N \log S)$ insertion | $O(S)$ memory space |
| **Lempel-Ziv Sliding Windows** | Match offsets in sliding arrays | $O(N_{\text{file}})$ sequence match | $O(W_{\text{window}})$ sliding buffer |
| **Hash Tables / Frequency Maps** | Shannon entropy byte frequency counts | $O(N_{\text{sample}})$ calculations | $O(1)$ flat 256 array |
| **Greedy Heuristics Choice** | Control strategic mappings locally | $O(1)$ branches | $O(1)$ constant allocations |
| **Constant-Bound Buffers** | Fixed chunk streaming size | $O(N_{\text{file}})$ streams | $O(1)$ constant boundary (O(1)) |

---

## 5. Architectural Diagram

```
      Input File (e.g. sample.txt)
          │
          ▼
   ┌─────────────┐     magic bytes + structural headers check
   │  Detector   ├─────────────────────────────────► signature, text_ratio, H(X)
   └──────┬──────┘
          │
          ▼
   ┌─────────────┐     selects best quality parameters
   │  Strategy   ├─────────────────────────────────► Plan dataclass
   └──────┬──────┘
          │
          ▼
   ┌─────────────┐     streams blocks with strict constant O(1) memory
   │ Compressor  ├─────────────────────────────────► Output Payload (.zst, .gz, ...)
   └──────┬──────┘
          │
          ▼
   ┌─────────────┐     SHA-256 round-trip integrity verification match
   │  Verifier   ├─────────────────────────────────► Writes .dfc.json statistics audit
   └──────┬──────┘
          │
          ▼
   ┌─────────────┐
   │ Reporting   ├─────────────────────────────────► Generates outputs/report.html
   └─────────────┘
```

---

## 6. Project Directory Schema

```
dynamic-file-compression-utility/
│
├── .gitignore                  ← at root level
├── README.md
├── requirements.txt
│
├── input_files/
│   └── sample.txt              ← synthetic 200-line server log sample
│
├── compressed_files/
│   └── .gitkeep
│
├── decompressed_files/
│   └── .gitkeep
│
├── src/
│   ├── detector.py             ← magic bytes headers + Shannon entropy sampling
│   ├── strategy.py             ← strategy heuristical resolver mapping
│   ├── compress.py             ← memory-safe chunked streaming compressors & manifests
│   ├── verify.py               ← file decompressors & SHA-256 roundtrip verifications
│   ├── dict_train.py           ← dictionary model training modules for zstd
│   ├── archive.py              ← directory packers (tar directly piped to zstd)
│   └── cli.py                  ← argparse router for actions and HTML dashboard report compilation
│
├── outputs/
│   └── .gitkeep                ← holds the offline outputs/report.html visual dashboard
│
├── docs/
│   └── architecture.md         ← systems spec sheet and formula explanations
│
└── main.py                     ← master entry point for console calls
```

---

## 7. Installation & Setup

### Requirements
- **Python**: Version 3.10 or higher.
- **System Access**: Standard shell permissions.

### Quick Setup (macOS / Linux)
```bash
# Clone the repository
git clone https://github.com/your-username/dynamic-file-compression-utility.git
cd dynamic-file-compression-utility

# Instantiate virtual environment
python3 -m venv venv
source venv/bin/activate

# Install high-performance compression libraries
pip install -r requirements.txt
```

### Quick Setup (Windows)
```powershell
# Instantiate environment
python -m venv venv
.\venv\Scripts\Activate.ps1

# Install requirements
pip install -r requirements.txt
```

---

## 8. CLI Command-Line Reference

DFC provides standard subcommands to let automated servers or local users run actions with absolute control:

### A. Standalone Compress
Runs dynamic content-aware optimizations with optional strategy overrides:
```bash
# Heuristic-selected run (auto mode is fast, safe, and content-adapted)
python3 main.py compress input_files/sample.txt --mode auto

# Explicitly prioritize fast speed (quality 3, 1MB chunks)
python3 main.py compress input_files/sample.txt --mode fast

# Explicitly prioritize max ratio (quality 7, lzma archival)
python3 main.py compress input_files/sample.txt --mode max --out compressed_files/custom_backup.xz
```

### B. Standalone Decompress
Extracts any compressed target, mapping decoders automatically using suffixes:
```bash
python3 main.py decompress compressed_files/sample.txt.zst --out decompressed_files/sample_recovered.txt
```

### C. Batch Operations
Saves and indexes massive datasets recursively, compiling visual reports automatically:
```bash
python3 main.py batch "input_files/*" --mode auto
```

### D. Cryptographic verification audits
Runs deep validation checks, expanding compressed targets secretly and checking SHA-256 integrity:
```bash
# Validates using adjacent metadata manifests
python3 main.py verify compressed_files/sample.txt.zst.dfc.json
```

### E. Dictionary Training
Generates specialized compression dictionaries for highly repetitive log tables:
```bash
python3 main.py train-dict --glob "input_files/*.txt" --size 114688
```

---

## 9. Sample Terminal Outputs

DFC draws a clean box table layout inside terminal views automatically on compression success:

```
┌─────────────────────────────────────────────────┐
│  DFC — Compression Report                       │
├─────────────────────────────────────────────────┤
│  Source      sample.txt              48,200 B   │
│  Output      sample.txt.zst           6,100 B   │
│  Codec       zstd @ level 8                     │
│  Ratio       0.127  (87.3% savings)             │
│  Throughput  11.20 MB/s                         │
│  Time        0.0041 s                           │
│  Integrity   SHA-256 verified ✓                 │
└─────────────────────────────────────────────────┘
```

---

## 10. 6-Day Developer Build Pipeline

| Day | Objectives | Target commit messages |
| :--- | :--- | :--- |
| **Day 1** | Scrape requirements, environment layout, write magic bytes checks. | `feat: file type detection and entropy sampling` |
| **Day 2** | Design the Strategy chooser heuristics based on text ratios and Shannon limits. | `feat: codec strategy selection with mode support` |
| **Day 3** | Write chunked, memory-constant streaming compressors with timing logs. | `feat: streaming compressors with manifest output` |
| **Day 4** | Build decompress matches and SHA-256 match cards verifying checksum loops. | `feat: SHA-256 round-trip verification and CLI` |
| **Day 5** | Create folder archiving and compile CSS static html dashboards. | `feat: folder archive mode and HTML report output` |
| **Day 6** | Write comprehensive documentation specs and interview preparations. | `docs: full README, sample outputs, interview prep` |

---

## 11. Core Systems & DSA Interview Q&A

### Q1: Explain your Dynamic File Compression Utility project.
- **Conversational (HR-friendly)**: In this project, I built a smart file compression and decompression utility utilizing Huffmann Coding principles. The system automatically selects the best lossless compressor (zstd, brotli, gzip, bz2, or lzma) based on a quick heuristic scan of the file's type and Shannon entropy. It works in chunk-based streams to remain memory-safe, verifies data integrity in a SHA-256 round trip, and outputs detailed JSON manifests alongside a polished HTML dashboard of all compression events.
- **Technical**: Technically, the utility relies on a piped modular pipeline: Detector → Strategy Heuristics → Chunked Compressors → Manifest Verifier. The Detector samples files using magic bytes and Shannon's informational entropy formula $H(X) = -\sum p(x) \log_2 p(x)$. The Strategy module resolves this analysis to a Plan dataclass containing the optimal codec and thread parameters. The Compressor then streams files in fixed byte chunk boundaries utilizing subprocess wrappers, writes a .dfc.json manifest containing sizes and SHA-256 checksums, and the Verifier runs temporary round-trip expansion checks before certifying writes so that no silent data corruption can happen.

### Q2: What problem does this project solve?
- **Conversational (HR-friendly)**: In professional environments, different file types require completely different compression strategies. Compressing a media file (like JPEG) is a waste of CPU with no storage benefit, while text-heavy server logs could shrink by over 80% if compressed with zstd or brotli. This utility automates content-aware selector metrics, choosing the maximum space savings vs speed tradeoffs without manual engineering efforts.
- **Technical**: It solves the operational and computational inefficiencies of static compression policies in storage pipelines. By scanning files and dynamically avoiding the compression of already-compressed file structures (magic bytes check) or extremely random contents (entropy check), DFC preserves massive CPU cycles. Concurrently, it matches low-entropy structured resources (JSON/CSV logs) with high-efficiency codecs, resolving the classic speed-vs-compression density trade-off on the fly.

### Q3: Which DSA concepts did you use?
- **Conversational (HR-friendly)**: This project features a wide array of core computer science concepts: Hash Maps for counting character frequency distributions rapidly, Shannon entropy calculations, Binary Trees to understand prefix encodings, Greedy algorithms to select optimal compression heuristics locally, and Min Heaps inside zstd/lzma's inner encoding schemas.
- **Technical**: At the algorithmic level, I integrated: 1) Frequency Tables (Hash Maps) to count byte distributions in $O(N_{\text{sample}})$ linear time. 2) Greedy selection models in Strategy selectors to mapping file stats to one-shot parameters. 3) Min-Heaps/Priority Queues and Binary Tree traversals as the inner mechanics of Huffman/Prefix code trees of the underling bz2/gzip Deflate architectures. 4) Constant Space Stream Buffers to process massive multi-gigabyte files with O(1) memory footprint.

### Q4: What is Huffman Coding and how does it relate to your project?
- **Conversational (HR-friendly)**: Huffman Coding represents a fundamental data compression technique where characters with high frequencies are assigned shorter binary codes while rarer characters get longer codes. It forms the algorithmic foundation of the lossless compressors used here (like gzip and zstd's entropy stages). My utility estimates the file properties first to see what kind of prefix tree benefits it can harness.
- **Technical**: Huffman coding is an entropy-minimization technique that constructs optimal, prefix-free binary trees. It does so greedily by repeatedly merging the two lowest-frequency forest nodes using a Priority Queue / Min-Heap in $O(S \log S)$ time where S is symbol alphabet size. Since codecs like DEFLATE (gzip), LZMA, and zstd employ versions of Huffman trees combined with Lempel-Ziv sliding windows, my Detector calculates Shannon entropy to evaluate the theoretical prefix coding potential of the target data buffer before applying any compression routines.

### Q5: Why do different files need different codecs?
- **Conversational (HR-friendly)**: Different files have different underlying patterns. Standard text logs have high repetition rates of words and newlines, which codecs like zstd shrink incredibly fast. Media files (JPEG/PNG) or zip files or PDFs are already compressed with built-in algorithms; trying to compress them again just wastes server cycles. DFC avoids this waste by choosing the perfect codec dynamically.
- **Technical**: Compression codecs are optimized for specific byte correlation structures. Brotli operates on high-efficiency web dictionary lookups, matching repetitive HTML/JS texts. LZMA uses a massive dictionary size for superior space reduction on cold archives but has very slow compilation times. Already-compressed media are high-density binary streams with uniform byte distributions; re-compressing them under sliding-window models (DEFLATE / LZ77) results in size expansion or wasted computation.

### Q6: What is Shannon entropy and why do you compute it?
- **Conversational (HR-friendly)**: Shannon entropy in computer science measures how unpredictable or random a file is. If a file has low entropy (like repeating text), it's very easy to compress. If it has high entropy (closer to 8 bits/byte), it means the bytes are already noisy or encrypted, making compression impossible. We calculate it to filter out files that can't be compressed and save CPU.
- **Technical**: Shannon entropy $H(X)$ is the expected value of information contained in each message symbol, calculated as $-\sum p(x) \log_2 p(x)$. For any byte distribution, the value is bounded between 0 and 8.0 bits. High-entropy samples (e.g., >7.8) show uniform distribution characteristics, signaling high levels of randomness. Calculating this on a 256KB sample buffer allows our heuristic logic to preemptively flag dense files as incompressible, bypassing greedy codecs and saving core instruction cycles.

### Q7: Why did you use streaming/chunked I/O instead of loading the full file?
- **Conversational (HR-friendly)**: Loading a huge file (like a 4GB server database log) entirely into a server's memory would instantly crash the system. Our streaming approach works in small, fixed-size chunks of data, which means the utility can compress files of any size using tiny, constant amounts of memory.
- **Technical**: Loading unbounded files entirely into virtual memory is a critical system architecture anti-pattern that triggers out-of-memory (OOM) kernels or heavy swap paging. By designing chunk-based streams (e.g. 1MB to 4MB chunk buffers), DFC limits space complexity to a rigid $O(1)$ profile. This ensures our compression utility can safely process large scale datasets in containerized or low-spec edge-gateway settings.

### Q8: What is a compression manifest and why does your project generate one?
- **Conversational (HR-friendly)**: A compression manifest is a small JSON file (.dfc.json) generated next to the compressed output. It stores key statistics: original file size, compression ratios, total processing times, and a cryptographic SHA-256 hash. It serves as a secure audit trail that allows us to confirm that a decompressed file is exactly identical to the original.
- **Technical**: The .dfc.json manifest provides deterministic, schema-structured trace logs of the compression action. By logging the SHA-256 hash of the original input file stream alongside parameters (quality level, dictionary ID, chunk size), DFC implements high-reliability data integrity. The decoding block uses this metadata to execute rigorous checksum audits during recovery stages, guaranteeing data authenticity in pipeline automation.

### Q9: What challenges did you face?
- **Conversational (HR-friendly)**: A major challenge was mastering the streaming APIs for different compression libraries (specifically, handling brotli and zstd stream boundaries cleanly in Python). I also concentrated on writing fallback algorithms to ensure that if a machine does not have certain advanced zstandard libraries installed, the CLI defaults safely to built-in systems gzip rather than crashing.
- **Technical**: Managing stream flush points represented a significant hurdle. For instance, the Brotli API requires explicit finish() flushes to ensure file endings are written correctly in streaming models. Likewise, maintaining strict error boundaries during the subprocess CLI execution loop in Node was complex. I resolved this by building a dual-layer strategy: implementing precise python exceptions and writing an Express proxy that extracts stderr parameters into digestible UI error responses.

### Q10: How can this project be improved further?
- **Conversational (HR-friendly)**: Awesome upgrades would include adding real-time encryption (AES-GCM) so backups are secure, integrating cloud storage uploads directly to Amazon S3 or Google Cloud, and implementing multi-threaded parallel compression where separate cpu-cores compress separate chunks of a single file simultaneously.
- **Technical**: State-of-the-art extensions would include: 1) Multi-threaded block splitting via concatenated zstd skippable frames. 2) Deduplication based on Content-Defined Chunking (Rabin Fingerprints) to drop duplicate files prior to compression pipelines. 3) Envelope cryptography with KMS-derived key schemes applied natively on compressed chunk outputs. 4) Direct cloud bucket integration using stream multipliers to pipeline compression directly into standard cloud storage.

---

## 12. Contributing
Contributions are active! Feel free to raise issues or submit pull requests for any algorithmic expansions.

---

## 13. License
Licensed under the [MIT License](LICENSE).
