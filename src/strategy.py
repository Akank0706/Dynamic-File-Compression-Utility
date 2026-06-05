import pathlib
from dataclasses import dataclass
from src.detector import magic_type, sample_stats, guess_mime

@dataclass
class Plan:
    codec: str
    level: int
    chunk: int
    threads: int
    store: bool = False
    dict_id: str | None = None
    reason: str = ""   # human-readable explanation of why this codec was chosen

def choose_strategy(path: str, mode: str = "auto") -> Plan:
    """Decision heuristics engine for dynamic file compression strategy based on entropy and mime-type."""
    mt = magic_type(path)
    
    # Standard formats that are already compressed – don't attempt compression
    if mt in {"gzip", "bz2", "xz", "zstd", "jpeg", "png", "zip", "pdf"}:
        return Plan(
            codec="store",
            level=0,
            chunk=1024 * 1024,
            threads=0,
            store=True,
            reason=f"File already compressed via '{mt}'"
        )
        
    mime = guess_mime(path)
    
    # Media files (already highly compressed binary files) - store
    if mime.startswith("image/") or mime.startswith("video/") or mime.startswith("audio/"):
        return Plan(
            codec="store",
            level=0,
            chunk=1024 * 1024,
            threads=0,
            store=True,
            reason=f"Media file of MIME type '{mime}' is already optimized"
        )
        
    s = sample_stats(path)
    entropy = s.get("entropy", 0.0)
    text_ratio = s.get("text_ratio", 0.0)
    
    # Check if file has exceptionally high entropy (e.g. random bytes, encrypted files)
    if entropy > 7.85 and text_ratio < 0.1:
        return Plan(
            codec="store",
            level=0,
            chunk=1024 * 1024,
            threads=0,
            store=True,
            reason="Extremely high entropy indicates incompressible/encrypted binary data"
        )

    # Fast Mode: prioritized rapid, low-impact compression
    if mode == "fast":
        return Plan(
            codec="zstd",
            level=3,
            chunk=1024 * 1024,
            threads=0,
            reason="User selected Fast Mode: zstd level 3 for high throughput"
        )
        
    # Max Mode: prioritized maximum size reduction ignoring CPU overhead
    if mode == "max":
        return Plan(
            codec="lzma",
            level=7,
            chunk=1024 * 1024,
            threads=0,
            reason="User selected Max Mode: lzma level 7 for archival ratio"
        )
        
    # Text or log diagnostics
    texty = text_ratio > 0.7 and entropy < 7.7
    
    if "text" in mime or texty or mime in {"application/json", "text/csv", "application/javascript"}:
        # Brotli is incredible for text, but zstd is much faster. Let's use zstd with a high level for auto logs
        return Plan(
            codec="zstd",
            level=8,
            chunk=4 * 1024 * 1024, 
            threads=0,
            reason="Detected text/log content: optimized using zstd @ level 8 with 4MB chunking"
        )
        
    # Default balanced mode
    return Plan(
        codec="zstd",
        level=6,
        chunk=2 * 1024 * 1024, 
        threads=0,
        reason="Default balanced heuristic: zstd @ level 6 with 2MB chunking"
    )
