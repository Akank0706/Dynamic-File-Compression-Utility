import gzip
import bz2
import lzma
import pathlib
import os
import hashlib
import json
import time
from src.strategy import choose_strategy, Plan

# Try to import optional packages with graceful user warning fallbacks
try:
    import zstandard as zstd
except ImportError:
    zstd = None

try:
    import brotli
except ImportError:
    brotli = None

def sha256_file(path: str) -> str:
    """Computes SHA-256 in memory-safe chunks (1MB)."""
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()

def compress_file(src: str, dst: str | None = None, mode: str = "auto") -> dict:
    """Streams compression of a source file to dynamic outputs using the planned codec."""
    src_path = pathlib.Path(src)
    if not src_path.is_file():
        raise FileNotFoundError(f"Source file {src} not found")
        
    plan = choose_strategy(src, mode)
    
    # Setup automatic output path if none is provided
    if not dst:
        ext_map = {
            "store": ".store",
            "zstd": ".zst",
            "brotli": ".br",
            "gzip": ".gz",
            "bz2": ".bz2",
            "lzma": ".xz"
        }
        dst = str(src_path) + ext_map.get(plan.codec, ".zst")
        
    dst_path = pathlib.Path(dst)
    # Ensure directory exists
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    
    t0 = time.perf_counter()
    sha_hash = sha256_file(src)
    
    if plan.store:
        # Just copy file chunks to destination
        with open(src, 'rb') as fi, open(dst, 'wb') as fo:
            for chunk in iter(lambda: fi.read(1 << 20), b''):
                fo.write(chunk)
                
    elif plan.codec == "zstd":
        if zstd is None:
            # Fallback to standard library gzip if external library missing in runtime
            print("[Warning] 'zstandard' library not found. Falling back to gzip streaming.")
            plan.codec = "gzip"
            plan.level = min(9, max(1, plan.level))
            with open(src, 'rb') as fi, gzip.open(dst, 'wb', compresslevel=plan.level) as fo:
                for chunk in iter(lambda: fi.read(plan.chunk), b''):
                    fo.write(chunk)
        else:
            # Full zstd streaming
            cctx = zstd.ZstdCompressor(level=plan.level, threads=plan.threads or 0)
            with open(src, 'rb') as fi, open(dst, 'wb') as fo:
                with cctx.stream_writer(fo) as zw:
                    for chunk in iter(lambda: fi.read(plan.chunk), b''):
                        zw.write(chunk)
                        
    elif plan.codec == "brotli":
        if brotli is None:
            # Fallback to standard library lzma if external library missing in runtime
            print("[Warning] 'brotli' library not found. Falling back to lzma streaming.")
            plan.codec = "lzma"
            with open(src, 'rb') as fi, lzma.open(dst, 'wb', preset=min(9, plan.level)) as fo:
                for chunk in iter(lambda: fi.read(plan.chunk), b''):
                    fo.write(chunk)
        else:
            # Full brotli streaming
            # Brotli handles quality between 0 and 11
            quality = min(11, max(0, plan.level))
            enc = brotli.Compressor(quality=quality)
            with open(src, 'rb') as fi, open(dst, 'wb') as fo:
                for chunk in iter(lambda: fi.read(plan.chunk), b''):
                    fo.write(enc.process(chunk))
                fo.write(enc.finish())
                
    elif plan.codec == "gzip":
        with open(src, 'rb') as fi, gzip.open(dst, 'wb', compresslevel=plan.level) as fo:
            for chunk in iter(lambda: fi.read(plan.chunk), b''):
                fo.write(chunk)
                
    elif plan.codec == "bz2":
        # bz2 level must be 1 to 9
        bz2_level = min(9, max(1, plan.level))
        with open(src, 'rb') as fi, bz2.open(dst, 'wb', compresslevel=bz2_level) as fo:
            for chunk in iter(lambda: fi.read(plan.chunk), b''):
                fo.write(chunk)
                
    elif plan.codec == "lzma":
        # lzma preset must be 0 to 9
        lz_preset = min(9, max(0, plan.level))
        with open(src, 'rb') as fi, lzma.open(dst, 'wb', preset=lz_preset) as fo:
            for chunk in iter(lambda: fi.read(plan.chunk), b''):
                fo.write(chunk)
    else:
        raise ValueError(f"Unknown codec: {plan.codec}")
        
    elapsed = time.perf_counter() - t0
    return _manifest(src, dst, plan, elapsed, sha_hash)

def _manifest(src: str, dst: str, plan: Plan, elapsed_sec: float, sha256_hash: str) -> dict:
    """Assembles and writes the .dfc.json statistics manifest adjacent to compressed file."""
    src_size = pathlib.Path(src).stat().st_size
    dst_size = pathlib.Path(dst).stat().st_size
    
    ratio = dst_size / src_size if src_size > 0 else 1.0
    savings = (1 - ratio) * 100
    
    # Throughput in MB/s
    orig_mb = src_size / (1024 * 1024)
    throughput = orig_mb / elapsed_sec if elapsed_sec > 0 else 0.0
    
    manifest = {
        "source": str(src),
        "output": str(dst),
        "codec": plan.codec,
        "level": plan.level,
        "chunk": plan.chunk,
        "dict_id": plan.dict_id,
        "sha256": sha256_hash,
        "orig_bytes": src_size,
        "out_bytes": dst_size,
        "ratio": round(ratio, 4),
        "savings_pct": round(savings, 2),
        "elapsed_sec": round(elapsed_sec, 4),
        "throughput_mbps": round(throughput, 2)
    }
    
    manifest_path = dst + ".dfc.json"
    with open(manifest_path, 'w') as f:
        json.dump(manifest, f, indent=2)
        
    return manifest

def compress_batch(paths: list[str], mode: str = "auto") -> list[dict]:
    """Compresses multiple files in batch and reports final cumulative savings."""
    manifests = []
    print("\n" + "="*80)
    print(f"| {'BATCH COMPRESSION RUN (Mode: ' + mode + ')':^76} |")
    print("="*80)
    print(f"| {'Filename':<30} | {'Codec':<10} | {'Original (B)':<12} | {'Savings %':<10} | {'Time (s)':<8} |")
    print("-"*80)
    
    for path in paths:
        try:
            m = compress_file(path, mode=mode)
            manifests.append(m)
            name = pathlib.Path(m["source"]).name
            if len(name) > 28:
                name = name[:25] + "..."
            codec_lbl = f"{m['codec']}@{m['level']}"
            print(f"| {name:<30} | {codec_lbl:<10} | {m['orig_bytes']:<12,} | {m['savings_pct']:>8.1f}% | {m['elapsed_sec']:>7.2f}s |")
        except Exception as e:
            print(f"| {pathlib.Path(path).name:<30} | {'FAILED':<10} | {'-':<12} | {'-':<10} | {str(e)[:15]:<8} |")
            
    print("="*80)
    
    # Write aggregated dashboard HTML if there are successful compression runs
    if manifests:
        try:
            from src.cli import generate_report
            generate_report(manifests)
        except Exception as e:
            print(f"[Warning] Unable to generate HTML dashboard report: {e}")
            
    return manifests
