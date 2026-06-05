import pathlib
import random
import sys

try:
    import zstandard as zstd
except ImportError:
    zstd = None

def train_dict(glob_pattern: str = "input_files/*.txt", dict_size: int = 112 * 1024) -> str:
    """Collects training chunks from pattern-matched files and outputs a specialized zstd dictionary."""
    if zstd is None:
        raise ImportError("zstandard library is required to train dictionaries.")
        
    paths = list(pathlib.Path(".").glob(glob_pattern))
    if not paths:
        # Search relative to current dir as well
        paths = list(pathlib.Path(".").rglob(glob_pattern))
        
    if not paths:
        print(f"[Warning] No files matched glob pattern: '{glob_pattern}'")
        return ""
        
    samples = []
    for p in paths:
        if p.is_file() and p.stat().st_size > 0:
            try:
                b = p.read_bytes()
                # Draw random chunks of 4KB to train dictionary
                limit = min(50, len(b) // 4096)
                if limit == 0 and len(b) >= 256:
                    # Small files get fully sampled
                    samples.append(b)
                else:
                    for _ in range(limit):
                        i = random.randrange(0, max(1, len(b) - 4096))
                        samples.append(b[i:i+4096])
            except Exception as e:
                print(f"[Warning] Skipping file {p.name} due to read error: {e}", file=sys.stderr)
                
    if len(samples) < 10:
        print(f"[Warning] Only collected {len(samples)} sample chunks. zstd recommends at least 10 chunks (preferably 100+) for optimal dictionary training.")
        if not samples:
            raise ValueError("No valid sample data found to train dictionary.")
            
    try:
        print(f"Training zstd dictionary size={dict_size} bytes with {len(samples)} samples...")
        dictionary = zstd.train_dictionary(dict_size, samples)
        
        # Unique identifier for the dictionary
        dict_id = f"zstd_dict_{dict_size}_{len(paths)}"
        dict_path = pathlib.Path(f"{dict_id}.dict")
        dict_path.write_bytes(dictionary.as_bytes())
        
        print(f"[✓] zstd dictionary trained successfully: {dict_id}.dict ({dict_path.stat().st_size / 1024:.2f} KB)")
        return dict_id
    except Exception as e:
        print(f"[Error training dictionary] {e}", file=sys.stderr)
        raise e
