import gzip
import bz2
import lzma
import json
import hashlib
import pathlib
import sys

# Try to import optional packages with graceful warning fallbacks
try:
    import zstandard as zstd
except ImportError:
    zstd = None

try:
    import brotli
except ImportError:
    brotli = None

def sha256_stream(fp) -> str:
    """Computes SHA-256 hash of an open file-like stream in memory-safe chunks (1MB)."""
    h = hashlib.sha256()
    for chunk in iter(lambda: fp.read(1 << 20), b""):
         h.update(chunk)
    return h.hexdigest()

def decompress(src: str, dst: str | None = None) -> str:
    """Auto-detects codec type from the extension of the compressed file and decompresses it."""
    src_path = pathlib.Path(src)
    if not src_path.is_file():
        raise FileNotFoundError(f"Compressed file {src} not found")
        
    ext = src_path.suffix.lower()
    
    # Resolve default decompressed path
    if not dst:
        if ext in {".zst", ".br", ".gz", ".xz", ".bz2", ".store"}:
            # e.g., sample.txt.zst -> sample.txt
            dst = str(src_path.with_suffix(''))
        else:
            dst = str(src_path) + ".decompressed"
            
    dst_path = pathlib.Path(dst)
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    
    if ext == ".store":
        # Just direct byte-by-byte copy
        with open(src, 'rb') as fi, open(dst, 'wb') as fo:
            for chunk in iter(lambda: fi.read(1 << 20), b''):
                fo.write(chunk)
                
    elif ext == ".zst":
        if zstd is None:
            # Fallback to gzip decompressor if file was compressed as gzip fallback
            print("[Warning] 'zstandard' library not found. Checking if file is gzip format.")
            try:
                with gzip.open(src, 'rb') as fi, open(dst, 'wb') as fo:
                    for chunk in iter(lambda: fi.read(1 << 20), b''):
                        fo.write(chunk)
            except Exception:
                raise ImportError("zstandard library is missing. Cannot decompress '.zst' format.")
        else:
            d = zstd.ZstdDecompressor()
            with open(src, 'rb') as fi, open(dst, 'wb') as fo:
                with d.stream_reader(fi) as dr:
                    for chunk in iter(lambda: dr.read(1 << 20), b''):
                        fo.write(chunk)
                        
    elif ext == ".br":
        if brotli is None:
            raise ImportError("brotli library is missing. Cannot decompress '.br' format.")
        with open(src, 'rb') as fi, open(dst, 'wb') as fo:
            # Brotli does not expose standard chunked streaming decompressors in Python simply,
            # so we decompress the read contents. This is the official documented approach for brotli.
            fo.write(brotli.decompress(fi.read()))
            
    elif ext == ".gz":
        with gzip.open(src, 'rb') as fi, open(dst, 'wb') as fo:
            for chunk in iter(lambda: fi.read(1 << 20), b''):
                fo.write(chunk)
                
    elif ext == ".bz2":
        with bz2.open(src, 'rb') as fi, open(dst, 'wb') as fo:
            for chunk in iter(lambda: fi.read(1 << 20), b''):
                fo.write(chunk)
                
    elif ext == ".xz" or ext == ".lzma":
        with lzma.open(src, 'rb') as fi, open(dst, 'wb') as fo:
            for chunk in iter(lambda: fi.read(1 << 20), b''):
                fo.write(chunk)
                
    else:
        raise ValueError(f"Unknown extension {ext}. Unable to map to a supported compression codec.")
        
    return dst

def verify(manifest_path: str) -> bool:
    """Performs a round-trip integrity validation by decompressing to a temporary file and checking SHA-256."""
    mp = pathlib.Path(manifest_path)
    if not mp.is_file():
        raise FileNotFoundError(f"Manifest file {manifest_path} not found")
        
    with open(manifest_path, 'r') as f:
        man = json.load(f)
        
    out_file = man["output"]
    src_hash = man["sha256"]
    
    # Decompress to temporary file for verification
    tmp_verify = out_file + ".verify.tmp"
    try:
        decompress(out_file, tmp_verify)
        
        with open(tmp_verify, 'rb') as f:
            computed_hash = sha256_stream(f)
            
        is_ok = computed_hash == src_hash
        return is_ok
    except Exception as e:
        print(f"[Error during verification] {e}", file=sys.stderr)
        return False
    finally:
        # Cleanup verification temp files
        pathlib.Path(tmp_verify).unlink(missing_ok=True)

def verify_and_report(manifest_path: str) -> bool:
    """Verifies file integrity and prints a styled terminal summary card."""
    print("─" * 60)
    print(f"VERIFYING INTEGRITY FOR: {pathlib.Path(manifest_path).name}")
    print("─" * 60)
    
    try:
        with open(manifest_path, 'r') as f:
            man = json.load(f)
            
        print(f"Sourced File   : {man['source']}")
        print(f"Compressed File: {man['output']}")
        print(f"Claimed Codec  : {man['codec']} @ level {man['level']}")
        print(f"Expected Hash  : {man['sha256']}")
        
        t0 = time.perf_counter()
        is_ok = verify(manifest_path)
        elapsed = time.perf_counter() - t0
        
        if is_ok:
            print("\n" + "╔" + "═" * 38 + "╗")
            print("║  INTEGRITY CHECK: SUCCESS            ║")
            print("║  SHA-256 Verification Verified [ ✓ ]  ║")
            print(f"║  Verified in {elapsed:.3f} seconds            ║")
            print("╚" + "═" * 38 + "╝")
            return True
        else:
            print("\n" + "╔" + "═" * 38 + "╗")
            print("║  INTEGRITY CHECK: FAILED [ ✗ ]       ║")
            print("║  HASHES DO NOT MATCH OR CORRUPTED!   ║")
            print("╚" + "═" * 38 + "╝")
            return False
            
    except Exception as e:
        print(f"\n[CRITICAL FAILURE] Error running verification system: {e}")
        return False
