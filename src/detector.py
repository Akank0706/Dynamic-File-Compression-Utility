import mimetypes
import struct
import zlib
import pathlib
import math
from collections import Counter

MAGIC = {
    b"\x1F\x8B": "gzip",
    b"\x42\x5A\x68": "bz2",
    b"\xFD\x37\x7A\x58\x5A\x00": "xz",
    b"\x28\xB5\x2F\xFD": "zstd",
    b"\xFF\xD8\xFF": "jpeg",
    b"\x89PNG\r\n\x1A\n": "png",
    b"PK\x03\x04": "zip",
    b"%PDF-": "pdf",
    b"\x2F\x2F\x2F\x20": "brotli" # Brotli files don't have standard magic bytes but let's include as fallback
}

def magic_type(path: str) -> str | None:
    """Reads first 16 bytes of file and returns matched compression/media type format."""
    try:
        p = pathlib.Path(path)
        if not p.is_file():
            return None
        with open(path, 'rb') as f:
            head = f.read(16)
        for m, t in MAGIC.items():
            if head.startswith(m):
                return t
        
        # Check files by extensions if magic fails or check common compressed extensions
        ext = p.suffix.lower()
        if ext == ".zst": return "zstd"
        elif ext == ".br": return "brotli"
        elif ext == ".gz": return "gzip"
        elif ext == ".bz2": return "bz2"
        elif ext == ".xz": return "xz"
        elif ext == ".zip": return "zip"
        elif ext == ".tar": return "tar"
        
        return None
    except Exception:
        return None

def sample_stats(path: str, n: int = 256 * 1024) -> dict:
    """Computes sample size-capped Shannon entropy, text_ratio and newline count."""
    try:
        p = pathlib.Path(path)
        if not p.is_file() or p.stat().st_size == 0:
            return {"entropy": 0.0, "text_ratio": 0.0, "nl": 0, "newline_density": 0.0}
        
        with open(path, 'rb') as f:
            buf = f.read(n)
            
        if not buf:
            return {"entropy": 0.0, "text_ratio": 0.0, "nl": 0, "newline_density": 0.0}
            
        total = len(buf)
        
        # Calculate Shannon entropy H(X) = -sum(p(x) * log2 p(x))
        c = Counter(buf)
        entropy = -sum((count / total) * math.log2(count / total) for count in c.values())
        
        # Calculate printable ASCII and spacing ratios
        # Includes standard characters (32 to 126) and Tab (9), Newline (10), CR (13)
        text_bytes_count = sum(1 for b in buf if 32 <= b <= 126 or b in (9, 10, 13))
        text_ratio = text_bytes_count / total
        
        # Calculate Newline count and density per KB
        nl_count = buf.count(b'\n')
        # Density: newlines per KB of sample data
        newline_density = nl_count / (total / 1024.0) if total > 0 else 0.0
        
        return {
            "entropy": round(entropy, 4),
            "text_ratio": round(text_ratio, 4),
            "nl": nl_count,
            "newline_density": round(newline_density, 2)
        }
    except Exception as e:
        return {"entropy": 0.0, "text_ratio": 0.0, "nl": 0, "newline_density": 0.0, "error": str(e)}

def guess_mime(path: str) -> str:
    """Identifies the MIME type of a file with octet-stream as safe fallback."""
    mt, _ = mimetypes.guess_type(path)
    return mt or "application/octet-stream"

def describe(path: str) -> str:
    """Returns a neat details summary string about the file's structure."""
    m_type = magic_type(path) or "unknown"
    mime = guess_mime(path)
    stats = sample_stats(path)
    h = stats.get("entropy", 0.0)
    tr = stats.get("text_ratio", 0.0)
    nl = stats.get("nl", 0)
    
    return f"File: {pathlib.Path(path).name} | MIME: {mime} | Signature: {m_type} | Entropy: {h} | TextRatio: {tr:.2%} | Newlines: {nl}"
