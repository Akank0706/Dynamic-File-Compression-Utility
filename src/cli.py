import argparse
import pathlib
import sys
import time
import json
import glob

from src.compress import compress_file, compress_batch
from src.verify import verify, verify_and_report, decompress
from src.dict_train import train_dict

def print_report(m: dict):
    """Draws a clean, professional ASCII terminal box summarizing the results."""
    src_name = pathlib.Path(m["source"]).name
    out_name = pathlib.Path(m["output"]).name
    
    # Format limits for text line width
    if len(src_name) > 20: src_name = src_name[:17] + "..."
    if len(out_name) > 20: out_name = out_name[:17] + "..."
    
    src_f = f"{src_name:<20} {m['orig_bytes']:>13,} B"
    out_f = f"{out_name:<20} {m['out_bytes']:>13,} B"
    codec_f = f"{m['codec']} @ level {m['level']}"
    ratio_f = f"{m['ratio']:.3f}  ({m['savings_pct']:.1f}% savings)"
    tp_f = f"{m['throughput_mbps']:.2f} MB/s"
    time_f = f"{m['elapsed_sec']:.4f} s"
    
    try:
        # Check integrity instantly during reports
        verified = verify(m["output"] + ".dfc.json")
        verify_lbl = "SHA-256 verified ✓" if verified else "Verification failed ✗"
    except Exception:
        verify_lbl = "SHA-256 state unverified"

    print("┌─────────────────────────────────────────────────┐")
    print("│  DFC — Compression Report                       │")
    print("├─────────────────────────────────────────────────┤")
    print(f"│  Source      {src_f:<34} │")
    print(f"│  Output      {out_f:<34} │")
    print(f"│  Codec       {codec_f:<34} │")
    print(f"│  Ratio       {ratio_f:<34} │")
    print(f"│  Throughput  {tp_f:<34} │")
    print(f"│  Time        {time_f:<34} │")
    print(f"│  Integrity   {verify_lbl:<34} │")
    print("└─────────────────────────────────────────────────┘")

def generate_report(manifests: list[dict], out_path: str = "outputs/report.html"):
    """Compiles the metrics into a self-contained, theme-matching interactive HTML report."""
    out_p = pathlib.Path(out_path)
    out_p.parent.mkdir(parents=True, exist_ok=True)
    
    # Calculate Aggregate calculations
    total_files = len(manifests)
    total_orig = sum(m.get("orig_bytes", 0) for m in manifests)
    total_comp = sum(m.get("out_bytes", 0) for m in manifests)
    avg_ratio = total_comp / total_orig if total_orig > 0 else 1.0
    avg_savings = (1 - avg_ratio) * 100
    
    # Calculate Codec distributions
    codec_distribution = {}
    for m in manifests:
        cod = m.get("codec", "store")
        codec_distribution[cod] = codec_distribution.get(cod, 0) + 1
        
    codec_percentages = {}
    for k, v in codec_distribution.items():
        codec_percentages[k] = (v / total_files) * 100
        
    dist_html_list = []
    # Style details for codecs
    badge_colors = {
        "store": "background-color: #30363d; color: #8b949e;",
        "zstd": "background-color: rgba(0, 212, 255, 0.15); color: #00d4ff;",
        "brotli": "background-color: rgba(246, 111, 40, 0.15); color: #f66f28;",
        "gzip": "background-color: rgba(88, 166, 255, 0.15); color: #58a6ff;",
        "bz2": "background-color: rgba(187, 128, 250, 0.15); color: #bb80fa;",
        "lzma": "background-color: rgba(219, 109, 168, 0.15); color: #db6da8;"
    }
    
    for codec, count in codec_distribution.items():
        pct = (count / total_files) * 100
        pct_bar_w = f"{pct:.1f}%"
        dist_html_list.append(f"""
        <div style="margin-bottom: 16px;">
            <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 6px;">
                <span class="monospace" style="color: #c9d1d9;">{codec}</span>
                <span style="color: #8b949e;">{count} file(s) ({pct:.1f}%)</span>
            </div>
            <div style="height: 8px; background-color: #21262d; border-radius: 4px; overflow: hidden;">
                <div style="height: 100%; width: {pct_bar_w}; background: linear-gradient(90deg, #00d4ff, #00a0bf);"></div>
            </div>
        </div>
        """)
        
    codec_dist_html = "".join(dist_html_list) if dist_html_list else "<div style='color: #8b949e;'>No batch distributions record.</div>"

    # Assemble File Rows
    file_rows = []
    for m in manifests:
        name = pathlib.Path(m["source"]).name
        codec_tag = f"{m['codec']}@{m['level']}"
        badge_style = badge_colors.get(m['codec'], "background-color: #21262d; color: #c9d1d9;")
        
        # Determine warning configurations or safe ratio
        ratio_lvl_color = "#3fb950"
        if m["ratio"] > 0.8:
            ratio_lvl_color = "#e3b341" # Poor savings
        elif m["ratio"] > 0.5:
            ratio_lvl_color = "#58a6ff" # Medium output
            
        file_rows.append(f"""
        <tr style="border-bottom: 1px solid #21262d;">
            <td class="monospace" style="padding: 12px; color: #c9d1d9; text-align: left;">{name}</td>
            <td class="monospace" style="padding: 12px; text-align: center;">
                <span style="padding: 4px 8px; border-radius: 9999px; font-size: 11px; font-weight: 600; {badge_style}">{codec_tag}</span>
            </td>
            <td class="monospace align-right" style="padding: 12px; color: #8b949e;">{m['orig_bytes']:,} B</td>
            <td class="monospace align-right" style="padding: 12px; color: #c9d1d9;">{m['out_bytes']:,} B</td>
            <td class="monospace align-right" style="padding: 12px; color: {ratio_lvl_color};">{m['ratio']:.3f}</td>
            <td class="monospace align-right" style="padding: 12px; color: #3fb950; font-weight: bold;">{m['savings_pct']:.1f}%</td>
            <td class="monospace align-right" style="padding: 12px; color: #8b949e;">{m['elapsed_sec']:.3f} s</td>
        </tr>
        """)
    table_rows_html = "".join(file_rows)

    # Compile Full HTML
    html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>DFC - Compression Analytics Dashboard</title>
    <!-- Dark elegant font styles -->
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
    <style>
        * {{
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }}
        body {{
            background-color: #0d1117;
            color: #c9d1d9;
            font-family: 'Inter', -apple-system, sans-serif;
            padding: 40px;
            min-height: 100vh;
        }}
        header {{
            max-width: 1200px;
            margin: 0 auto 30px auto;
            border-bottom: 1px solid #21262d;
            padding-bottom: 20px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }}
        h1 {{
            font-size: 24px;
            font-weight: 600;
            color: #f0f6fc;
            letter-spacing: -0.5px;
            display: flex;
            align-items: center;
            gap: 10px;
        }}
        .brand-accent {{
            color: #00d4ff;
            font-family: 'JetBrains Mono', monospace;
        }}
        .timestamp {{
            font-size: 12px;
            color: #8b949e;
            font-family: 'JetBrains Mono', monospace;
        }}
        .monospace {{
            font-family: 'JetBrains Mono', 'Fira Code', monospace;
        }}
        .align-right {{
            text-align: right;
        }}
        .grid-stats {{
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
            gap: 20px;
            max-width: 1200px;
            margin: 0 auto 30px auto;
        }}
        .stat-card {{
            background-color: #161b22;
            border: 1px solid #21262d;
            padding: 20px;
            border-radius: 6px;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            height: 120px;
        }}
        .stat-card.accent-blue {{ border-left: 4px solid #00d4ff; }}
        .stat-card.accent-cyan {{ border-left: 4px solid #00d4ff; }}
        .stat-card.accent-green {{ border-left: 4px solid #3fb950; }}
        .stat-card.accent-amber {{ border-left: 4px solid #e3b341; }}
        
        .stat-label {{
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
            color: #8b949e;
            letter-spacing: 0.5px;
        }}
        .stat-value {{
            font-size: 24px;
            font-weight: bold;
            color: #f0f6fc;
            margin-top: 10px;
            font-family: 'JetBrains Mono', monospace;
        }}
        .grid-charts {{
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(450px, 1fr));
            gap: 20px;
            max-width: 1200px;
            margin: 0 auto 40px auto;
        }}
        .chart-panel {{
            background-color: #161b22;
            border: 1px solid #21262d;
            border-radius: 6px;
            padding: 24px;
            min-height: 250px;
        }}
        .panel-title {{
            font-size: 14px;
            font-weight: 600;
            color: #f0f6fc;
            margin-bottom: 20px;
            border-bottom: 1px solid #21262d;
            padding-bottom: 10px;
        }}
        .table-container {{
            max-width: 1200px;
            margin: 0 auto;
            background-color: #161b22;
            border: 1px solid #21262d;
            border-radius: 6px;
            overflow: hidden;
        }}
        table {{
            width: 100%;
            border-collapse: collapse;
        }}
        th {{
            background-color: #0d1117;
            color: #8b949e;
            font-weight: 500;
            font-size: 12px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            padding: 12px;
            border-bottom: 1px solid #21262d;
        }}
        tr:hover {{
            background-color: #1c2128;
        }}
        .gauge-container {{
            display: flex;
            align-items: center;
            justify-content: center;
            height: calc(100% - 40px);
            position: relative;
        }}
        .gauge-text {{
            position: absolute;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            top: 55%;
            left: 50%;
            transform: translate(-50%, -50%);
        }}
        .gauge-num {{
            font-size: 32px;
            font-weight: bold;
            font-family: 'JetBrains Mono', monospace;
            color: #f0f6fc;
        }}
        .gauge-lbl {{
            font-size: 11px;
            color: #8b949e;
            text-transform: uppercase;
            margin-top: 4px;
        }}
    </style>
</head>
<body>
    <header>
        <h1><span class="brand-accent">DFC</span> Dynamic Compression utility</h1>
        <span class="timestamp">Generated on: {time.strftime('%Y-%m-%d %H:%M:%S UTC', time.gmtime())}</span>
    </header>

    <div class="grid-stats">
        <div class="stat-card accent-blue">
            <span class="stat-label">Files Processed</span>
            <span class="stat-value">{total_files}</span>
        </div>
        <div class="stat-card accent-cyan">
            <span class="stat-label">Original Total</span>
            <span class="stat-value">{total_orig:,} B</span>
        </div>
        <div class="stat-card accent-green">
            <span class="stat-label">Compressed Total</span>
            <span class="stat-value">{total_comp:,} B</span>
        </div>
        <div class="stat-card {'accent-green' if avg_savings >= 40 else 'accent-amber'}">
            <span class="stat-label">Average Savings</span>
            <span class="stat-value">{avg_savings:.1f}%</span>
        </div>
    </div>

    <div class="grid-charts">
        <div class="chart-panel">
            <div class="panel-title">Codec Distribution Overview</div>
            {codec_dist_html}
        </div>
        <div class="chart-panel">
            <div class="panel-title">Overall Savings Audit Arc</div>
            <div class="gauge-container">
                <svg width="220" height="150" viewBox="0 0 220 150">
                    <!-- Background arc -->
                    <path d="M 30,130 A 80,80 0 0,1 190,130" fill="none" stroke="#21262d" stroke-width="12" stroke-linecap="round"/>
                    <!-- Filler indicator arc -->
                    <path d="M 30,130 A 80,80 0 0,1 190,130" fill="none" stroke="{'#3fb950' if avg_savings >= 40 else '#e3b341'}" stroke-width="12" stroke-linecap="round"
                          stroke-dasharray="{251.2 * (avg_savings / 100)}, 251.2"/>
                </svg>
                <div class="gauge-text">
                    <span class="gauge-num">{avg_savings:.1f}%</span>
                    <span class="gauge-lbl">Saved Bytes</span>
                </div>
            </div>
        </div>
    </div>

    <div class="table-container">
        <table>
            <thead>
                <tr>
                    <th style="text-align: left; padding: 12px;">File Path</th>
                    <th style="text-align: center; padding: 12px;">Codec & Quality</th>
                    <th class="align-right" style="padding: 12px;">Original Size</th>
                    <th class="align-right" style="padding: 12px;">Compressed Size</th>
                    <th class="align-right" style="padding: 12px;">Compression Ratio</th>
                    <th class="align-right" style="padding: 12px;">Space Saved</th>
                    <th class="align-right" style="padding: 12px;">Time Spent</th>
                </tr>
            </thead>
            <tbody>
                {table_rows_html}
            </tbody>
        </table>
    </div>
</body>
</html>
"""
    with open(out_path, "w") as f:
        f.write(html_content)
    print(f"[✓] Dashboard compression report generated successfully at: '{out_path}'")

def main():
    """argparse CLI parser and dispatcher logic."""
    parser = argparse.ArgumentParser(prog="dfc", description="DFC: Dynamic File Compression Utility CLI")
    subparsers = parser.add_subparsers(dest="cmd", title="subcommands", description="Available actions")
    
    # compress
    c = subparsers.add_parser("compress", help="Compress a file using dynamic heuristics")
    c.add_argument("path", help="Path to single file of interest")
    c.add_argument("--mode", choices=["auto", "fast", "balanced", "max"], default="auto", help="Strategy profile")
    c.add_argument("--out", help="Optional explicit output path destination")
    
    # decompress
    d = subparsers.add_parser("decompress", help="Decompress a file auto-detecting format parameters")
    d.add_argument("path", help="Path to compressed file")
    d.add_argument("--out", help="Optional destination path file location")
    
    # verify
    v = subparsers.add_parser("verify", help="Decompress and verify files match original hashes")
    v.add_argument("manifest", help="Path to .dfc.json statistics manifest")
    
    # batch
    b = subparsers.add_parser("batch", help="Compress multiple files via pattern selector")
    b.add_argument("glob", help="Glob pattern string filter (e.g., 'input_files/*.txt')")
    b.add_argument("--mode", choices=["auto", "fast", "balanced", "max"], default="auto", help="Strategy profile")
    
    # train-dict
    t = subparsers.add_parser("train-dict", help="Train custom dictionaries for zstd directories")
    t.add_argument("--glob", default="*.txt", help="Glob filter matching training inputs")
    t.add_argument("--size", type=int, default=112 * 1024, help="Target byte count for final dictionary")
    
    # report
    r = subparsers.add_parser("report", help="Read out a manifest file into box layout reports")
    r.add_argument("manifest", help="Path to file .dfc.json manifest details")

    args = parser.parse_args()
    
    if args.cmd == "compress":
        t0 = time.time()
        try:
            m = compress_file(args.path, dst=args.out, mode=args.mode)
            print(f"[✓] File Compressed Successfully")
            print_report(m)
            # Compile individual stats to report
            generate_report([m])
        except Exception as e:
            print(f"[CRITICAL ERROR during 'compress'] {e}", file=sys.stderr)
            sys.exit(1)
            
    elif args.cmd == "decompress":
        try:
            path = decompress(args.path, dst=args.out)
            print(f"[✓] File Decompressed successfully: {path}")
        except Exception as e:
            print(f"[CRITICAL ERROR during 'decompress'] {e}", file=sys.stderr)
            sys.exit(1)
            
    elif args.cmd == "verify":
        try:
            verify_and_report(args.manifest)
        except Exception as e:
            print(f"[CRITICAL ERROR during 'verify'] {e}", file=sys.stderr)
            sys.exit(1)
            
    elif args.cmd == "batch":
        matches = glob.glob(args.glob)
        if not matches:
            # Fallback search locally
            matches = glob.glob("input_files/" + args.glob)
        if not matches:
            print(f"[Error] No files matched glob constraint: '{args.glob}'", file=sys.stderr)
            sys.exit(1)
            
        print(f"Discovered {len(matches)} files matching batch pattern. Compressing...")
        compress_batch(matches, mode=args.mode)
        
    elif args.cmd == "train-dict":
        try:
            train_dict(args.glob, args.size)
        except Exception as e:
            print(f"[CRITICAL ERROR during 'train-dict'] {e}", file=sys.stderr)
            sys.exit(1)
            
    elif args.cmd == "report":
        try:
            if not pathlib.Path(args.manifest).is_file():
                print(f"[Error] Manifest path {args.manifest} is not readable.", file=sys.stderr)
                sys.exit(1)
            with open(args.manifest, "r") as f:
                manifest_data = json.load(f)
            print_report(manifest_data)
        except Exception as e:
            print(f"[CRITICAL ERROR loading report] {e}", file=sys.stderr)
            sys.exit(1)
            
    else:
        parser.print_help()

if __name__ == "__main__":
    main()
