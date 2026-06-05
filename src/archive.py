import tarfile
import pathlib
import sys

try:
    import zstandard as zstd
except ImportError:
    zstd = None

def compress_folder(folder: str, dst: str | None = None, level: int = 8) -> str:
    """Pivots folder contents into a streaming tarball compressed with zstandard."""
    folder_path = pathlib.Path(folder)
    if not folder_path.is_dir():
        raise NotADirectoryError(f"{folder} is not a valid directory")
        
    if not dst:
        if zstd is None:
            dst = str(folder_path.name) + ".tar.gz"
        else:
            dst = str(folder_path.name) + ".tar.zst"
            
    dst_path = pathlib.Path(dst)
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    
    if zstd is None:
        print("[Warning] 'zstandard' missing. Compressing using standard tar.gz fallbacks instead.")
        with tarfile.open(dst, mode="w:gz") as tar:
            tar.add(folder, arcname=folder_path.name)
        return dst
        
    cctx = zstd.ZstdCompressor(level=level)
    with open(dst, 'wb') as fo:
        with cctx.stream_writer(fo) as zw:
            with tarfile.open(mode="w|", fileobj=zw) as tar:
                tar.add(folder, arcname=folder_path.name)
                
    print(f"[✓] Directory archived and compressed to: {dst} ({dst_path.stat().st_size / 1024:.2f} KB)")
    return dst

def decompress_folder(src: str, dst_dir: str = ".") -> str:
    """Streams a zstd-compressed tarball into uncompressed folders."""
    src_path = pathlib.Path(src)
    if not src_path.is_file():
        raise FileNotFoundError(f"Archive file {src} not found")
        
    pathlib.Path(dst_dir).mkdir(parents=True, exist_ok=True)
    
    # Check if archive was formatted with fallback gzip or zst
    is_gz = src.endswith(".tar.gz") or src.endswith(".tgz")
    
    if is_gz or zstd is None:
        if not is_gz:
            print("[Warning] 'zstandard' missing. Trying to load archive as standard tar.gz.")
        with tarfile.open(src, mode="r:gz" if is_gz else "r:*") as tar:
            tar.extractall(path=dst_dir)
        return dst_dir
        
    # Standard tar.zst extraction
    dctx = zstd.ZstdDecompressor()
    with open(src, 'rb') as fi:
        with dctx.stream_reader(fi) as dr:
            with tarfile.open(mode="r|", fileobj=dr) as tar:
                tar.extractall(path=dst_dir)
                
    print(f"[✓] Archive '{src}' extracted successfully to '{dst_dir}'")
    return dst_dir
