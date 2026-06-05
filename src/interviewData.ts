import { InterviewQA } from "./types";

export const INTERVIEW_QUESTIONS: InterviewQA[] = [
  {
    id: 1,
    question: "Explain your Dynamic File Compression Utility project.",
    hrAnswer: "In this project, I built a smart file compression and decompression utility utilizing Huffmann Coding principles. The system automatically selects the best lossless compressor (zstd, brotli, gzip, bz2, or lzma) based on a quick heuristic scan of the file's type and Shannon entropy. It works in chunk-based streams to remain memory-safe, verifies data integrity in a SHA-256 round trip, and outputs detailed JSON manifests alongside a polished HTML dashboard of all compression events.",
    techAnswer: "Technically, the utility relies on a piped modular pipeline: Detector → Strategy Heuristics → Chunked Compressors → Manifest Verifier. The Detector samples files using magic bytes and Shannon's informational entropy formula H(X) = -Σ log2(p(x)) * p(x). The Strategy module resolves this analysis to a Plan dataclass containing the optimal codec and thread parameters. The Compressor then streams files in fixed byte chunk boundaries utilizing subprocess wrappers, writes a .dfc.json manifest containing sizes and SHA-256 checksums, and the Verifier runs temporary round-trip expansion checks before certifying writes so that no silent data corruption can happen."
  },
  {
    id: 2,
    question: "What problem does this project solve?",
    hrAnswer: "In professional environments, different file types require completely different compression strategies. Compressing a media file (like JPEG) is a waste of CPU with no storage benefit, while text-heavy server logs could shrink by over 80% if compressed with zstd or brotli. This utility automates content-aware selector metrics, choosing the maximum space savings vs speed tradeoffs without manual engineering efforts.",
    techAnswer: "It solves the operational and computational inefficiencies of static compression policies in storage pipelines. By scanning files and dynamically avoiding the compression of already-compressed file structures (magic bytes check) or extremely random contents (entropy check), DFC preserves massive CPU cycles. Concurrently, it matches low-entropy structured resources (JSON/CSV logs) with high-efficiency codecs, resolving the classic speed-vs-compression density trade-off on the fly."
  },
  {
    id: 3,
    question: "Which DSA concepts did you use?",
    hrAnswer: "This project features a wide array of core computer science concepts: Hash Maps for counting character frequency distributions rapidly, Shannon entropy calculations, Binary Trees to understand prefix encodings, Greedy algorithms to select optimal compression heuristics locally, and Min Heaps inside zstd/lzma's inner encoding schemas.",
    techAnswer: "At the algorithmic level, I integrated: 1) Frequency Tables (Hash Maps) to count byte distributions in O(N_sample) linear time. 2) Greedy selection models in Strategy selectors to mapping file stats to one-shot parameters. 3) Min-Heaps/Priority Queues and Binary Tree traversals as the inner mechanics of Huffman/Prefix code trees of the underling bz2/gzip Deflate architectures. 4) Constant Space Stream Buffers to process massive multi-gigabyte files with O(1) memory footprint."
  },
  {
    id: 4,
    question: "What is Huffman Coding and how does it relate to your project?",
    hrAnswer: "Huffman Coding represents a fundamental data compression technique where characters with high frequencies are assigned shorter binary codes while rarer characters get longer codes. It forms the algorithmic foundation of the lossless compressors used here (like gzip and zstd's entropy stages). My utility estimates the file properties first to see what kind of prefix tree benefits it can harness.",
    techAnswer: "Huffman coding is an entropy-minimization technique that constructs optimal, prefix-free binary trees. It does so greedily by repeatedly merging the two lowest-frequency forest nodes using a Priority Queue / Min-Heap in O(S log S) time where S is symbol alphabet size. Since codecs like DEFLATE (gzip), LZMA, and zstd employ versions of Huffman trees combined with Lempel-Ziv sliding windows, my Detector calculates Shannon entropy to evaluate the theoretical prefix coding potential of the target data buffer before applying any compression routines."
  },
  {
    id: 5,
    question: "Why do different files need different codecs?",
    hrAnswer: "Different files have different underlying patterns. Standard text logs have high repetition rates of words and newlines, which codecs like zstd shrink incredibly fast. Media files (JPEG/PNG) or zip files or PDFs are already compressed with built-in algorithms; trying to compress them again just wastes server cycles. DFC avoids this waste by choosing the perfect codec dynamically.",
    techAnswer: "Compression codecs are optimized for specific byte correlation structures. Brotli operates on high-efficiency web dictionary lookups, matching repetitive HTML/JS texts. LZMA uses a massive dictionary size for superior space reduction on cold archives but has very slow compilation times. Already-compressed media are high-density binary streams with uniform byte distributions; re-compressing them under sliding-window models (DEFLATE / LZ77) results in size expansion or wasted computation."
  },
  {
    id: 6,
    question: "What is Shannon entropy and why do you compute it?",
    hrAnswer: "Shannon entropy in computer science measures how unpredictable or random a file is. If a file has low entropy (like repeating text), it's very easy to compress. If it has high entropy (closer to 8 bits/byte), it means the bytes are already noisy or encrypted, making compression impossible. We calculate it to filter out files that can't be compressed and save CPU.",
    techAnswer: "Shannon entropy H(X) is the expected value of information contained in each message symbol, calculated as -Σ p(x) * log2 p(x). For any byte distribution, the value is bounded between 0 and 8.0 bits. High-entropy samples (e.g., >7.8) show uniform distribution characteristics, signaling high levels of randomness. Calculating this on a 256KB sample buffer allows our heuristic logic to preemptively flag dense files as incompressible, bypassing greedy codecs and saving core instruction cycles."
  },
  {
    id: 7,
    question: "Why did you use streaming/chunked I/O instead of loading the full file?",
    hrAnswer: "Loading a huge file (like a 4GB server database log) entirely into a server's memory would instantly crash the system. Our streaming approach works in small, fixed-size chunks of data, which means the utility can compress files of any size using tiny, constant amounts of memory.",
    techAnswer: "Loading unbounded files entirely into virtual memory is a critical system architecture anti-pattern that triggers out-of-memory (OOM) kernels or heavy swap paging. By designing chunk-based streams (e.g. 1MB to 4MB chunk buffers), DFC limits space complexity to a rigid O(1) profile. This ensures our compression utility can safely process large scale datasets in containerized or low-spec edge-gateway settings."
  },
  {
    id: 8,
    question: "What is a compression manifest and why does your project generate one?",
    hrAnswer: "A compression manifest is a small JSON file (.dfc.json) generated next to the compressed output. It stores key statistics: original file size, compression ratios, total processing times, and a cryptographic SHA-256 hash. It serves as a secure audit trail that allows us to confirm that a decompressed file is exactly identical to the original.",
    techAnswer: "The .dfc.json manifest provides deterministic, schema-structured trace logs of the compression action. By logging the SHA-256 hash of the original input file stream alongside parameters (quality level, dictionary ID, chunk size), DFC implements high-reliability data integrity. The decoding block uses this metadata to execute rigorous checksum audits during recovery stages, guaranteeing data authenticity in pipeline automation."
  },
  {
    id: 9,
    question: "What challenges did you face?",
    hrAnswer: "A major challenge was mastering the streaming APIs for different compression libraries (specifically, handling brotli and zstd stream boundaries cleanly in Python). I also concentrated on writing fallback algorithms to ensure that if a machine does not have certain advanced zstandard libraries installed, the CLI defaults safely to built-in systems gzip rather than crashing.",
    techAnswer: "Managing stream flush points represented a significant hurdle. For instance, the Brotli API requires explicit finish() flushes to ensure file endings are written correctly in streaming models. Likewise, maintaining strict error boundaries during the subprocess CLI execution loop in Node was complex. I resolved this by building a dual-layer strategy: implementing precise python exceptions and writing an Express proxy that extracts stderr parameters into digestible UI error responses."
  },
  {
    id: 10,
    question: "How can this project be improved further?",
    hrAnswer: "Awesome upgrades would include adding real-time encryption (AES-GCM) so backups are secure, integrating cloud storage uploads directly to Amazon S3 or Google Cloud, and implementing multi-threaded parallel compression where separate cpu-cores compress separate chunks of a single file simultaneously.",
    techAnswer: "State-of-the-art extensions would include: 1) Multi-threaded block splitting via concatenated zstd skippable frames. 2) Deduplication based on Content-Defined Chunking (Rabin Fingerprints) to drop duplicate files prior to compression pipelines. 3) Envelope cryptography with KMS-derived key schemes applied natively on compressed chunk outputs. 4) Direct cloud bucket integration using stream multipliers to pipeline compression directly into standard cloud storage."
  }
];
