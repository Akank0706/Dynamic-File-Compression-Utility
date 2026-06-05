import React, { useState, useEffect, useRef } from "react";
import { 
  Terminal, 
  FileText, 
  Database, 
  Zap, 
  ShieldCheck, 
  Layers, 
  FolderOpen, 
  Cpu, 
  BookOpen, 
  Github, 
  RefreshCw, 
  Trash2, 
  Sliders, 
  CheckCircle2, 
  AlertCircle, 
  XCircle, 
  Download, 
  BarChart3, 
  HelpCircle,
  Clock,
  Play
} from "lucide-react";

import { DfcFile, FileGroup, CompressionPlan, DfcManifest, InterviewQA } from "./types";
import { INTERVIEW_QUESTIONS } from "./interviewData";

export default function App() {
  // Navigation Tabs state
  const [activeTab, setActiveTab] = useState<"sandbox" | "dashboard" | "architecture" | "interview" | "github">("sandbox");
  
  // Files States
  const [files, setFiles] = useState<FileGroup>({
    input: [],
    compressed: [],
    decompressed: [],
    outputs: []
  });
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [manifests, setManifests] = useState<DfcManifest[]>([]);

  // Selection state
  const [selectedInputPath, setSelectedInputPath] = useState<string>("");
  const [selectedCompressedPath, setSelectedCompressedPath] = useState<string>("");
  const [compressionMode, setCompressionMode] = useState<"auto" | "fast" | "balanced" | "max">("auto");
  
  // Input Custom File Creator States
  const [createFilename, setCreateFilename] = useState("api_telemetry.log");
  const [createContent, setCreateContent] = useState("");
  const [creatingFile, setCreatingFile] = useState(false);

  // Compression Action Running States
  const [actionInProgress, setActionInProgress] = useState(false);
  const [terminalLogs, setTerminalLogs] = useState<string[]>([
    "System initialized.",
    "Type 'python3 main.py --help' to list modules.",
    "Ready for content-aware compression testing."
  ]);
  const [lastManifest, setLastManifest] = useState<DfcManifest | null>(null);

  // Dictionary training states
  const [dictGlob, setDictGlob] = useState("input_files/*.txt");
  const [dictSize, setDictSize] = useState(114688);
  const [trainingDict, setTrainingDict] = useState(false);

  // Interview state
  const [selectedQA, setSelectedQA] = useState<number>(1);
  const [revealMode, setRevealMode] = useState<"hr" | "tech">("tech");

  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Quick Preset Sample Templates for file creator
  const LOG_TEMPLATES = {
    web_logs: {
      name: "web_server_logs.log",
      label: "Web Server Logs",
      desc: "Zstd text logs profile (Zstd@8)",
      content: `2026-06-04T12:00:10.104Z [INFO] req_id=req-x19 auth=user_90 status=200 path=/v1/users/412 size=1022 ms=34
2026-06-04T12:00:10.512Z [INFO] req_id=req-x20 auth=user_90 status=200 path=/v1/cart/items size=450 ms=12
2026-06-04T12:00:11.002Z [WARN] req_id=req-x21 status=403 path=/admin/sys-config error="Access Denied" ms=9
2026-06-04T12:00:12.911Z [INFO] req_id=req-x22 auth=user_12 status=200 path=/v1/health_check size=42 ms=4
2026-06-04T12:00:14.349Z [ERROR] req_id=req-x23 status=500 path=/v1/checkout error="GatewayTimeoutException" ms=902
2026-06-04T12:00:15.002Z [DEBUG] thread_id=thr-4 pool_active=8 pool_idle=42 cpu_pct=9.5 memory_bytes=51980311`
    },
    json_data: {
      name: "user_database.json",
      label: "JSON Schema",
      desc: "Structured key-value configuration",
      content: `{
  "users": [
    {"id": 1, "name": "Alice Peterson", "roles": ["developer", "admin"], "active": true, "score": 98.4},
    {"id": 2, "name": "Bob Jenkins", "roles": ["viewer"], "active": true, "score": 45.2},
    {"id": 3, "name": "Charlie Kovac", "roles": ["editor"], "active": false, "score": 75.0},
    {"id": 4, "name": "Diana Ross", "roles": ["developer"], "active": true, "score": 89.1}
  ],
  "configuration": {
    "engine": "zstd",
    "threads_allocated": 4,
    "dictionary_trained": false,
    "shannon_threshold": 7.7
  }
}`
    },
    redundant_text: {
      name: "compression_jargon.txt",
      label: "Repeating Words",
      desc: "Extreme keyword repetitions (low entropy)",
      content: `repeat repeat repeat repeat repeat repeat repeat repeat repeat repeat
DATASTRUCTURES DATASTRUCTURES DATASTRUCTURES DATASTRUCTURES DATASTRUCTURES
COMPRESSION COMPRESSION COMPRESSION COMPRESSION COMPRESSION COMPRESSION
A greedy algorithm makes the local optimal choice at each step.
A greedy algorithm makes the local optimal choice at each step.
A greedy algorithm makes the local optimal choice at each step.
Huffman Coding results in a prefix-free variable-length binary system tree.
Huffman Coding results in a prefix-free variable-length binary system tree.`
    },
    mock_photo: {
      name: "mock_photo.png",
      label: "Media Bypass",
      desc: "Media png format bypass rules (Store-only)",
      content: `\x89PNG\r\n\x1A\nIHDR_chunk_content_data_and_precompressed_pixel_bits_which_indicates_low_compression_ratio_store_bypass_safeguards`
    },
    encrypted_payload: {
      name: "encrypted_payload.bin",
      label: "Incompressible",
      desc: "High-entropy random sequence (Store-only)",
      content: `\x00\xFF\x80\xC0\x12\x34\x56\x78\x9A\xBC\xDE\xF0\x11\x22\x33\x44\x55\x66\x77\x88\x99\xAA\xBB\xCC\xDD\xEE\xFF_and_scrambled_highly_chaotic_elements_with_high_shannon_entropy_value_exceeding_standard_limits_for_safeguards`
    },
    order_history: {
      name: "order_history.csv",
      label: "CSV Database",
      desc: "Tabular entries for Dictionary Training",
      content: `id,timestamp,user_id,amount,payment_method,city,status
1001,2026-06-03 14:22:11,usr_9021,45.99,CreditCard,NewYork,COMPLETED
1002,2026-06-03 14:23:45,usr_1102,12.50,PayPal,SanFrancisco,COMPLETED
1003,2026-06-03 14:24:01,usr_9021,8.00,CreditCard,NewYork,REJECTED
1004,2026-06-03 14:25:29,usr_4829,120.00,BankTransfer,Boston,COMPLETED
1005,2026-06-03 14:26:50,usr_3310,25.40,PayPal,Chicago,COMPLETED
1006,2026-06-03 14:28:12,usr_1102,5.20,CreditCard,SanFrancisco,COMPLETED
1007,2026-06-03 14:30:05,usr_9021,150.00,CreditCard,NewYork,PENDING`
    },
    source_code: {
      name: "search_algorithm.js",
      label: "JS Source Code",
      desc: "Medium entropy ASCII text blocks",
      content: `function findShortestPath(graph, startNode, endNode) {
  const distances = {};
  const prev = {};
  const pq = new PriorityQueue();
  
  distances[startNode] = 0;
  pq.enqueue(startNode, 0);
  
  while (!pq.isEmpty()) {
    const { element: curr } = pq.dequeue();
    if (curr === endNode) break;
    
    for (const neighbor in graph[curr]) {
      const alt = distances[curr] + graph[curr][neighbor];
      if (alt < (distances[neighbor] || Infinity)) {
        distances[neighbor] = alt;
        prev[neighbor] = curr;
        pq.enqueue(neighbor, alt);
      }
    }
  }
  return { path: reconstructPath(prev, endNode), distance: distances[endNode] };
}`
    }
  };

  useEffect(() => {
    fetchFilesAndManifests();
  }, []);

  useEffect(() => {
    // Scroll terminal to bottom
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [terminalLogs]);

  const fetchFilesAndManifests = async () => {
    setLoadingFiles(true);
    try {
      const res = await fetch("/api/files");
      if (res.ok) {
        const data = await res.json();
        setFiles(data);
        
        // Auto-select first input and compressed if not selected
        if (data.input && data.input.length > 0 && !selectedInputPath) {
          setSelectedInputPath(data.input[0].path);
        }
        if (data.compressed && data.compressed.length > 0 && !selectedCompressedPath) {
          setSelectedCompressedPath(data.compressed[0].path);
        }
      }

      const mRes = await fetch("/api/manifests");
      if (mRes.ok) {
        const mData = await mRes.json();
        setManifests(mData);
      }
    } catch (e) {
      logTerminal("System", `Error listing directories: ${e}`);
    } finally {
      setLoadingFiles(false);
    }
  };

  const logTerminal = (module: string, message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setTerminalLogs(prev => [...prev, `[${timestamp}] [DFC-${module}] ${message}`]);
  };

  const handleCommandLogs = (stdout: string, stderr: string) => {
    if (stdout) {
      const lines = stdout.split("\n").filter(l => l.trim() !== "");
      setTerminalLogs(prev => [...prev, ...lines]);
    }
    if (stderr) {
      const lines = stderr.split("\n").filter(l => l.trim() !== "");
      setTerminalLogs(prev => [...prev, ...lines.map(l => `[ERR] ${l}`)]);
    }
  };

  // 1. CREATE CUSTOM LOG/TEXT FILE
  const handleCreateFile = async (presetKey?: keyof typeof LOG_TEMPLATES) => {
    setCreatingFile(true);
    const contentToPost = presetKey ? LOG_TEMPLATES[presetKey].content : createContent;
    const nameToPost = presetKey ? LOG_TEMPLATES[presetKey].name : createFilename;

    try {
      logTerminal("CLI", `Creating input file 'input_files/${nameToPost}'...`);
      const res = await fetch("/api/files/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: nameToPost, content: contentToPost })
      });

      if (res.ok) {
        const data = await res.json();
        logTerminal("System", `File written: ${data.path} (${data.size} bytes)`);
        if (!presetKey) {
          setCreateContent("");
        }
        await fetchFilesAndManifests();
        setSelectedInputPath(data.path);
      } else {
        const err = await res.json();
        logTerminal("System", `Error creating file: ${err.error}`);
      }
    } catch (e: any) {
      logTerminal("System", `Post exception: ${e.message}`);
    } finally {
      setCreatingFile(false);
    }
  };

  // 2. DELETE WORKSPACE FILE
  const handleDeleteFile = async (path: string) => {
    if (!confirm(`Are you sure you want to delete file '${path}' and its manifest logs?`)) return;
    try {
      logTerminal("System", `Requesting delete of ${path}...`);
      const res = await fetch("/api/files/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filePath: path })
      });

      if (res.ok) {
        logTerminal("System", `Successfully purged ${path}`);
        await fetchFilesAndManifests();
        if (selectedInputPath === path) setSelectedInputPath("");
        if (selectedCompressedPath === path) setSelectedCompressedPath("");
      } else {
        const err = await res.json();
        logTerminal("System", ` Purge error: ${err.error}`);
      }
    } catch (e: any) {
      logTerminal("System", `Purge exception: ${e.message}`);
    }
  };

  // 3. EXECUTE COMPRESS ACTION
  const handleCompress = async () => {
    if (!selectedInputPath) {
      logTerminal("User", "Select target input file from dropdown.");
      return;
    }
    setActionInProgress(true);
    logTerminal("Engine", `Launching content-aware analysis on '${selectedInputPath}'...`);
    
    try {
      const res = await fetch("/api/action/compress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourcePath: selectedInputPath, mode: compressionMode })
      });

      if (res.ok) {
        const data = await res.json();
        logTerminal("CLI", `$ python3 main.py compress "${selectedInputPath}" --mode "${compressionMode}"`);
        handleCommandLogs(data.stdout, data.stderr);
        
        if (data.success && data.manifest) {
          setLastManifest(data.manifest);
          logTerminal("Engine", `Successful round-trip plan completed. Codec: ${data.manifest.codec.toUpperCase()}@${data.manifest.level}. Savings: ${data.manifest.savings_pct}%`);
          setSelectedCompressedPath(data.manifest.output);
        } else {
          logTerminal("Engine", "Compression subroutine reported non-zero code mapping. Check fallback output logs.");
        }
        await fetchFilesAndManifests();
      } else {
        const err = await res.json();
        logTerminal("System", `Fatal error invoking compress route: ${err.error}`);
      }
    } catch (e: any) {
      logTerminal("System", `Compress exceptions: ${e.message}`);
    } finally {
      setActionInProgress(false);
    }
  };

  // 4. EXECUTE DECOMPRESS ACTION
  const handleDecompress = async () => {
    if (!selectedCompressedPath) {
      logTerminal("User", "Select compressed file to extract.");
      return;
    }
    setActionInProgress(true);
    logTerminal("Engine", `Opening compressed payload '${selectedCompressedPath}'...`);

    try {
      const res = await fetch("/api/action/decompress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ compressedPath: selectedCompressedPath })
      });

      if (res.ok) {
        const data = await res.json();
        logTerminal("CLI", `$ python3 main.py decompress "${selectedCompressedPath}"`);
        handleCommandLogs(data.stdout, data.stderr);
        if (data.success) {
          logTerminal("Decoders", `Successfully restored to '${data.destPath}'`);
        }
        await fetchFilesAndManifests();
      } else {
        const err = await res.json();
        logTerminal("System", `Fatal decompression route error: ${err.error}`);
      }
    } catch (e: any) {
      logTerminal("System", `Decompress exception: ${e.message}`);
    } finally {
      setActionInProgress(false);
    }
  };

  // 5. RUN SHA-256 INTEGRITY VERIFICATION
  const handleVerify = async () => {
    if (!selectedCompressedPath) {
      logTerminal("User", "Select target compressed file mapping.");
      return;
    }
    setActionInProgress(true);
    logTerminal("Audit", `Triggering cryptographic integrity audit for ${selectedCompressedPath}...`);

    try {
      const res = await fetch("/api/action/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ compressedPath: selectedCompressedPath })
      });

      if (res.ok) {
        const data = await res.json();
        logTerminal("CLI", `$ python3 main.py verify "${selectedCompressedPath}.dfc.json"`);
        handleCommandLogs(data.stdout, data.stderr);
        if (data.success) {
          logTerminal("Audit", "[VERIFICATION OK] Cryptographic check succeeded. Recovered bytes map 100% to source SHA-256.");
        } else {
          logTerminal("Audit", "[CRITICAL] Decoded bytes do not match expected manifest hash!");
        }
      } else {
        const err = await res.json();
        logTerminal("System", `Integrity audit failed to connect: ${err.error}`);
      }
    } catch (e: any) {
      logTerminal("System", `Verification exception: ${e.message}`);
    } finally {
      setActionInProgress(false);
    }
  };

  // 6. TRAIN ZSTD DICTIONARY
  const handleTrainDict = async () => {
    setTrainingDict(true);
    logTerminal("DictCorp", `Drawing random 4KB chunks from: '${dictGlob}'...`);

    try {
      const res = await fetch("/api/action/train-dict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ globPattern: dictGlob, size: dictSize })
      });

      if (res.ok) {
        const data = await res.json();
        logTerminal("CLI", `$ python3 main.py train-dict --glob "${dictGlob}" --size ${dictSize}`);
        handleCommandLogs(data.stdout, data.stderr);
        if (data.success && data.dictFile) {
          logTerminal("DictCorp", `[SUCCESS] Specialized compression dictionary saved as '${data.dictFile}'`);
        }
      } else {
        const err = await res.json();
        logTerminal("System", `Trainer route failed: ${err.error}`);
      }
    } catch (e: any) {
      logTerminal("System", `Trainer exception: ${e.message}`);
    } finally {
      setTrainingDict(false);
    }
  };

  // 7. BATCH COMPRESS ALL FILES
  const handleBatchCompress = async () => {
    setActionInProgress(true);
    logTerminal("Batch", `Scanning all input files under 'input_files/' folder...`);

    try {
      const res = await fetch("/api/action/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: compressionMode })
      });

      if (res.ok) {
        const data = await res.json();
        logTerminal("CLI", `$ python3 main.py batch "input_files/*" --mode "${compressionMode}"`);
        handleCommandLogs(data.stdout, data.stderr);
        if (data.success) {
          logTerminal("Batch", `Batch run complete. Generated new report dashboard! Check the Dashboard tab.`);
        }
        await fetchFilesAndManifests();
      } else {
        const err = await res.json();
        logTerminal("System", `Batch controller reported: ${err.error}`);
      }
    } catch (e: any) {
      logTerminal("System", `Batch compress exception: ${e.message}`);
    } finally {
      setActionInProgress(false);
    }
  };

  // Heuristic Simulation Plan displayer inside client
  const getEstimatedPlan = (filePath: string, mode: string): { codec: string; level: number; chunk: string; reason: string } => {
    if (!filePath) return { codec: "-", level: 0, chunk: "-", reason: "No file selected" };
    const name = filePath.split("/").pop() || "";
    const ext = name.split(".").pop()?.toLowerCase();

    if (["br", "zst", "gz", "xz", "bz2", "zip", "png", "jpg", "jpeg", "pdf"].includes(ext || "")) {
      return { codec: "store", level: 0, chunk: "1MB", reason: "Format already compressed; storing as-is to save CPU" };
    }

    if (mode === "fast") return { codec: "zstd", level: 3, chunk: "1MB", reason: "Fast profile chosen (low quality zstd)" };
    if (mode === "max") return { codec: "lzma", level: 7, chunk: "1MB", reason: "Max compression profile chosen (aggressive xz archival)" };

    if (name.includes("sample") || name.endsWith(".log") || name.endsWith(".txt") || name.endsWith(".json") || name.endsWith(".csv")) {
      return { codec: "zstd", level: 8, chunk: "4MB", reason: "Low-entropy structured text: optimized via text-bound zstd" };
    }

    return { codec: "zstd", level: 6, chunk: "2MB", reason: "Default balanced strategy selected" };
  };

  const estimatedPlan = getEstimatedPlan(selectedInputPath, compressionMode);

  // Stats aggregate computations
  const totalFiles = manifests.length;
  const totalOrigBytes = manifests.reduce((acc, m) => acc + m.orig_bytes, 0);
  const totalOutBytes = manifests.reduce((acc, m) => acc + m.out_bytes, 0);
  const averageSavings = totalOrigBytes > 0 ? ((1 - totalOutBytes / totalOrigBytes) * 100).toFixed(1) : "0.0";
  const averageRatio = totalOrigBytes > 0 ? (totalOutBytes / totalOrigBytes).toFixed(3) : "1.000";

  return (
    <div className="min-h-screen bg-[#0d1117] text-[#c9d1d9] flex flex-col antialiased selection:bg-[#00d4ff]/20 font-sans">
      
      {/* 1. Header Display bar */}
      <header className="border-b border-[#21262d] bg-[#161b22]/80 sticky top-0 z-50 px-6 py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          {/* Quick Mac-style container dots decoration for the Bento utility view */}
          <div className="flex items-center space-x-1.5 flex-shrink-0">
            <span className="w-3 h-3 bg-red-500 rounded-full"></span>
            <span className="w-3 h-3 bg-yellow-500 rounded-full"></span>
            <span className="w-3 h-3 bg-green-500 rounded-full"></span>
          </div>
          <div>
            <div className="flex items-center gap-3">
              <span className="bg-[#00d4ff]/10 text-[#00d4ff] border border-[#00d4ff]/30 text-[10px] font-mono px-2 py-0.5 rounded-none font-semibold tracking-widest uppercase">
                DSA PORTFOLIO PROJECT
              </span>
              <div className="flex items-center gap-1.5 text-xs text-[#3fb950] font-mono">
                <span className="w-1.5 h-1.5 bg-[#3fb950] rounded-full animate-ping"></span>
                <span className="tracking-widest uppercase font-semibold">ENGINE: ACTIVE</span>
              </div>
            </div>
            <h1 className="text-lg font-bold tracking-tight text-white mt-1 flex items-center gap-2 font-mono uppercase">
              <Layers className="w-4 h-4 text-[#00d4ff]" />
              DFC // DYNAMIC-FILE-COMPRESSION-UTILITY
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
          <div className="hidden lg:flex items-center space-x-2 border-r border-[#21262d] pr-4 mr-1 text-[11px]">
            <span className="text-[#8b949e]">SESSION:</span>
            <span className="text-white font-bold">0xFA42</span>
          </div>

          <button 
            id="refresh-workspace-files"
            onClick={fetchFilesAndManifests} 
            className="flex items-center gap-1.5 text-xs font-mono text-gray-400 hover:text-[#00d4ff] bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] px-3 py-1.5 rounded-none transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingFiles ? 'animate-spin' : ''}`} />
            REFRESH FILES
          </button>
          
          <a 
            href="/outputs/report.html" 
            target="_blank" 
            referrerPolicy="no-referrer"
            className="flex items-center gap-1.5 text-xs font-mono text-gray-400 hover:text-[#3fb950] bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] px-3 py-1.5 rounded-none transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            STANDALONE REPORT HTML
          </a>
        </div>
      </header>

      {/* 2. Aggregate Quick Metrics Row */}
      <section className="bg-[#0d1117] border-b border-[#21262d] px-6 py-4">
        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-[#161b22] border border-[#21262d] p-4 border-l-4 border-[#00d4ff] flex flex-col justify-between shadow-lg rounded-none">
            <p className="text-[10px] font-mono font-bold text-[#8b949e] uppercase tracking-wider">AGGREGATE SAVED FILES</p>
            <p className="text-2xl font-bold text-[#f0f6fc] font-mono mt-1">{totalFiles}</p>
          </div>
          <div className="bg-[#161b22] border border-[#21262d] p-4 border-l-4 border-[#00d4ff] flex flex-col justify-between shadow-lg rounded-none">
            <p className="text-[10px] font-mono font-bold text-[#8b949e] uppercase tracking-wider">TOTAL ORIGINAL</p>
            <p className="text-2xl font-bold text-[#f0f6fc] font-mono mt-1">{totalOrigBytes.toLocaleString()} B</p>
          </div>
          <div className="bg-[#161b22] border border-[#21262d] p-4 border-l-4 border-[#3fb950] flex flex-col justify-between shadow-lg rounded-none">
            <p className="text-[10px] font-mono font-bold text-[#8b949e] uppercase tracking-wider">TOTAL COMPRESSED</p>
            <p className="text-2xl font-bold text-[#3fb950] font-mono mt-1">{totalOutBytes.toLocaleString()} B</p>
          </div>
          <div className="bg-[#161b22] border border-[#21262d] p-4 border-l-4 border-[#3fb950] flex flex-col justify-between shadow-lg rounded-none">
            <p className="text-[10px] font-mono font-bold text-[#8b949e] uppercase tracking-wider">AVG SPACE SAVED</p>
            <p className="text-2xl font-bold text-[#3fb950] font-mono mt-1">{averageSavings}%</p>
          </div>
          <div className="bg-[#161b22] border border-[#21262d] p-4 border-l-4 border-[#e3b341] col-span-2 lg:col-span-1 flex flex-col justify-between shadow-lg rounded-none">
            <p className="text-[10px] font-mono font-bold text-[#8b949e] uppercase tracking-wider">AVG SYSTEM RATIO</p>
            <p className="text-2xl font-bold text-[#e3b341] font-mono mt-1">{averageRatio}</p>
          </div>
        </div>
      </section>

      {/* 3. Navigation Tab buttons */}
      <div className="bg-[#161b22]/40 border-b border-[#21262d] px-6">
        <div className="max-w-7xl mx-auto flex items-center overflow-x-auto gap-1 py-2">
          {[
            { id: "sandbox", label: "Interactive CLI Sandbox", icon: Terminal },
            { id: "dashboard", label: "Dynamic Dashboard HTML", icon: BarChart3 },
            { id: "architecture", label: "Systems Architecture Block", icon: Cpu },
            { id: "interview", label: "CS Interview prep deck (10 Q&A)", icon: BookOpen },
            { id: "github", label: "GitHub Proof-of-Work Guide", icon: Github },
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-btn-${tab.id}`}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold font-mono border rounded-none transition whitespace-nowrap cursor-pointer ${
                  active 
                    ? "bg-[#00d4ff]/10 text-[#00d4ff] border-[#00d4ff]/40" 
                    : "border-transparent text-gray-400 hover:text-gray-200 hover:bg-[#30363d]/30"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Main Body Body sections */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 flex flex-col gap-6">
        
        {/* ==================== ACTIVE VIEW: INTERACTIVE CLI SANDBOX ==================== */}
        {activeTab === "sandbox" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* LEFT 5 COLS: WORKSPACE DIR TRACKER & CREATOR */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              
              {/* Box A: Create test file mock */}
              <div className="bg-[#161b22] border border-[#21262d] rounded-none shadow-lg p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Sliders className="w-4 h-4 text-[#00d4ff]" />
                  <h3 className="font-bold text-[#f0f6fc] text-xs font-mono uppercase tracking-wider">
                    File Generator Sandbox
                  </h3>
                </div>
                <p className="text-gray-400 text-xs mb-4">
                  Write custom server log patterns or payload structures to seed files inside 
                  <code className="text-xs text-[#00d4ff] bg-[#1f242c] px-1.5 py-0.5 rounded-none ml-1 font-mono">/input_files</code> for evaluation.
                </p>

                <div className="mb-4">
                  <span className="block text-[10px] font-mono text-gray-500 uppercase tracking-wider mb-2 text-[#8b949e]">
                    Quick Seed Presets (For Heuristic Core Sections)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-1 border border-[#21262d] bg-[#0d1117] p-2">
                    {Object.entries(LOG_TEMPLATES).map(([key, item]) => (
                      <button
                        key={key}
                        onClick={() => handleCreateFile(key as any)}
                        className="flex flex-col text-left p-1.5 bg-[#161b22] hover:bg-[#21262d] hover:border-[#00d4ff]/50 border border-[#30363d] transition cursor-pointer"
                      >
                        <span className="text-xs font-mono font-bold text-[#00d4ff]">
                          + {item.label}
                        </span>
                        <span className="text-[9px] text-gray-400 font-mono mt-0.5 leading-tight">
                          {item.desc}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-mono text-gray-500 uppercase tracking-wider mb-1">
                      Sandbox Filename
                    </label>
                    <input 
                      type="text" 
                      value={createFilename}
                      onChange={(e) => setCreateFilename(e.target.value)}
                      className="w-full bg-[#0d1117] border border-[#21262d] rounded-none px-3 py-1.5 text-xs font-mono focus:outline-none focus:border-[#00d4ff]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-gray-500 uppercase tracking-wider mb-1">
                      Raw File Contents
                    </label>
                    <textarea 
                      rows={4}
                      value={createContent}
                      onChange={(e) => setCreateContent(e.target.value)}
                      placeholder="Paste text contents or log lines..."
                      className="w-full bg-[#0d1117] border border-[#21262d] rounded-none px-3 py-1.5 text-xs font-mono focus:outline-none focus:border-[#00d4ff] resize-none h-24"
                    />
                  </div>
                  <button
                    disabled={creatingFile || !createContent.trim()}
                    onClick={() => handleCreateFile()}
                    className="w-full bg-[#21262d] hover:bg-[#30363d] disabled:opacity-40 select-none text-xs text-[#00d4ff] border border-[#00d4ff]/30 hover:border-[#00d4ff] font-mono font-semibold py-2 rounded-none transition cursor-pointer"
                  >
                    {creatingFile ? "WRITING ON DISK..." : "SAVE MANUALLY"}
                  </button>
                </div>
              </div>

              {/* Box B: Physical Directory Tree Viewer */}
              <div className="bg-[#161b22] border border-[#21262d] rounded-none shadow-lg p-5 flex-1 max-h-[500px] flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <FolderOpen className="w-4 h-4 text-[#e3b341]" />
                    <h3 className="font-bold text-[#f0f6fc] text-xs font-mono uppercase tracking-wider">
                      Workspace Environment Files
                    </h3>
                  </div>
                  {loadingFiles && <RefreshCw className="w-3.5 h-3.5 animate-spin text-gray-500" />}
                </div>

                <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs font-mono">
                  
                  {/* Category 1: input_files */}
                  <div>
                    <div className="file-category-header flex items-center justify-between text-gray-500 uppercase text-[10px] tracking-wide border-b border-[#21262d]/50 pb-1 mb-2">
                      <span>/input_files (raw candidates)</span>
                      <span>{files.input.length} file(s)</span>
                    </div>
                    {files.input.length === 0 ? (
                      <p className="text-gray-600 italic pl-2 text-[11px]">No source files. Create one above!</p>
                    ) : (
                      <div className="space-y-1">
                        {files.input.map(f => (
                          <div 
                            key={f.path}
                            onClick={() => setSelectedInputPath(f.path)}
                            className={`flex items-center justify-between p-2 rounded-none border cursor-pointer transition ${
                              selectedInputPath === f.path 
                                ? "bg-[#00d4ff]/5 border-[#00d4ff]/30 text-[#00d4ff]" 
                                : "bg-[#0d1117]/40 border-transparent hover:bg-[#21262d]/40 text-gray-300"
                            }`}
                          >
                            <span className="flex items-center gap-2 truncate pr-2">
                              <FileText className="w-3.5 h-3.5 flex-shrink-0 text-[#00d4ff]" />
                              <span className="truncate">{f.name}</span>
                            </span>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <span className="text-gray-500 text-[10px]">{(f.size / 1024).toFixed(2)} KB</span>
                              <button 
                                onClick={(e) => { e.stopPropagation(); handleDeleteFile(f.path); }}
                                className="text-gray-600 hover:text-red-400 p-0.5 rounded-none transition cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Category 2: compressed_files */}
                  <div>
                    <div className="file-category-header flex items-center justify-between text-gray-500 uppercase text-[10px] tracking-wide border-b border-[#21262d]/50 pb-1 mb-2">
                      <span>/compressed_files</span>
                      <span>{files.compressed.length} file(s)</span>
                    </div>
                    {files.compressed.length === 0 ? (
                      <p className="text-gray-600 italic pl-2 text-[11px]">Compile input files to load zst/br payloads.</p>
                    ) : (
                      <div className="space-y-1">
                        {files.compressed.map(f => (
                          <div 
                            key={f.path}
                            onClick={() => setSelectedCompressedPath(f.path)}
                            className={`flex items-center justify-between p-2 rounded-none border cursor-pointer transition ${
                              selectedCompressedPath === f.path 
                                ? "bg-[#3fb950]/5 border-[#3fb950]/30 text-[#3fb950]" 
                                : "bg-[#0d1117]/40 border-transparent hover:bg-[#21262d]/40 text-gray-300"
                            }`}
                          >
                            <span className="flex items-center gap-2 truncate pr-2">
                              <Database className="w-3.5 h-3.5 flex-shrink-0 text-[#3fb950]" />
                              <span className="truncate">{f.name}</span>
                            </span>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <span className="text-gray-500 text-[10px]">{(f.size / 1024).toFixed(2)} KB</span>
                              <button 
                                onClick={(e) => { e.stopPropagation(); handleDeleteFile(f.path); }}
                                className="text-gray-600 hover:text-red-400 p-0.5 rounded-none transition cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Category 3: decompressed_files */}
                  <div>
                    <div className="file-category-header flex items-center justify-between text-gray-500 uppercase text-[10px] tracking-wide border-b border-[#21262d]/50 pb-1 mb-2">
                      <span>/decompressed_files</span>
                      <span>{files.decompressed.length} file(s)</span>
                    </div>
                    {files.decompressed.length === 0 ? (
                      <p className="text-gray-600 italic pl-2 text-[11px]">Run decompression and verify checks to extract files.</p>
                    ) : (
                      <div className="space-y-1">
                        {files.decompressed.map(f => (
                          <div 
                            key={f.path}
                            className="flex items-center justify-between p-2 rounded-none border bg-[#0d1117]/40 border-transparent text-gray-300"
                          >
                            <span className="flex items-center gap-2 truncate pr-2">
                              <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0 text-[#f66f28]" />
                              <span className="truncate">{f.name}</span>
                            </span>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <span className="text-gray-500 text-[10px]">{(f.size / 1024).toFixed(2)} KB</span>
                              <button 
                                onClick={(e) => { e.stopPropagation(); handleDeleteFile(f.path); }}
                                className="text-gray-600 hover:text-red-400 p-0.5 rounded-none transition cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                </div>
              </div>

            </div>

            {/* RIGHT 7 COLS: RUNTIME CLI PANEL & LIVE STATS CARD */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              
              {/* Box C: Core controls Sandbox panels */}
              <div className="bg-[#161b22] border border-[#21262d] rounded-none shadow-lg p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-[#00d4ff]" />
                    <h3 className="font-bold text-[#f0f6fc] text-xs font-mono uppercase tracking-wider">
                      Heuristics Engine Config
                    </h3>
                  </div>
                  <span className="text-[11px] font-mono text-[#00d4ff] bg-[#00d4ff]/10 px-2 py-0.5 rounded-none border border-[#00d4ff]/20">
                    REAL PYTHON RUNNER
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 text-xs">
                  <div>
                    <label className="block text-[10px] font-mono text-gray-500 uppercase tracking-wider mb-1">
                      Choose Target Candidate
                    </label>
                    <select 
                      value={selectedInputPath}
                      onChange={(e) => setSelectedInputPath(e.target.value)}
                      className="w-full bg-[#0d1117] border border-[#21262d] rounded-none px-3 py-2 font-mono text-xs focus:outline-none focus:border-[#00d4ff]"
                    >
                      <option value="">- Scan missing -</option>
                      {files.input.map(f => (
                        <option key={f.path} value={f.path}>{f.name} ({(f.size / 1024).toFixed(2)} KB)</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono text-gray-500 uppercase tracking-wider mb-1">
                      Heuristic compression profile Mode
                    </label>
                    <div className="flex border border-[#21262d] rounded-none overflow-hidden">
                      {["auto", "fast", "balanced", "max"].map(mode => (
                        <button
                          key={mode}
                          onClick={() => setCompressionMode(mode as any)}
                          className={`flex-1 text-[11px] font-mono py-2 text-center transition cursor-pointer ${
                            compressionMode === mode 
                              ? "bg-[#00d4ff]/10 text-[#00d4ff] font-semibold" 
                              : "bg-[#0d1117] hover:bg-[#1f242c]"
                          }`}
                        >
                          {mode.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Simulated Planning Heuristics Preview Box */}
                {selectedInputPath && (
                  <div className="bg-[#0d1117] border border-[#21262d] rounded-none p-4 mb-4">
                    <div className="flex items-center justify-between mb-2 pb-2 border-b border-[#21262d]/50 text-xs text-[#8b949e]">
                      <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase font-semibold">
                        <Sliders className="w-3.5 h-3.5 text-[#00d4ff]" />
                        Estimated Dynamic Optimization Plan:
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-xs font-mono">
                      <div>
                        <span className="block text-[10px] text-gray-500">SELECTED CODEC</span>
                        <span className="text-[#00d4ff] font-semibold uppercase">{estimatedPlan.codec}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-gray-500">METRICS LEVEL</span>
                        <span className="text-[#f0f6fc] font-semibold">{estimatedPlan.level === 0 ? "Bypass" : estimatedPlan.level}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-gray-500">CHUNK BOUNDS</span>
                        <span className="text-[#f0f6fc]">{estimatedPlan.chunk}</span>
                      </div>
                    </div>
                    <p className="text-[11px] text-gray-400 italic mt-3">
                      💡 {estimatedPlan.reason}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 mt-4">
                  <button
                    disabled={actionInProgress || !selectedInputPath}
                    onClick={handleCompress}
                    className="flex items-center justify-center gap-2 bg-[#00d4ff] hover:bg-[#00a2c2] disabled:opacity-30 disabled:hover:bg-[#00d4ff] text-black font-semibold font-mono text-xs py-3 rounded-none transition cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-black text-black" />
                    RUN COMPRESSION CLI
                  </button>
                  <button
                    disabled={actionInProgress}
                    onClick={handleBatchCompress}
                    className="flex items-center justify-center gap-2 bg-[#21262d] hover:bg-[#30363d] disabled:opacity-30 text-xs text-[#c9d1d9] border border-[#30363d] font-mono py-3 rounded-none transition cursor-pointer"
                  >
                    <Sliders className="w-4 h-4 text-gray-400" />
                    BATCH RUN ALL INPUTS
                  </button>
                </div>
              </div>

              {/* Box D: Real-Time Command Log Terminal Terminal */}
              <div className="bg-[#161b22] border border-[#21262d] rounded-none shadow-lg p-5 flex flex-col flex-1 min-h-[300px]">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-[#3fb950]" />
                    <h3 className="font-bold text-[#f0f6fc] text-xs font-mono uppercase tracking-wider">
                      Live CLI Subprocess Terminal Output
                    </h3>
                  </div>
                  <button 
                    onClick={() => setTerminalLogs(["[Terminal Logs Purged]"])}
                    className="text-[10px] font-mono text-gray-400 hover:text-[#00d4ff] bg-[#21262d] border border-[#30363d] px-2.5 py-1 transition rounded-none cursor-pointer"
                  >
                    CLEAR TERM
                  </button>
                </div>

                <div className="bg-[#0d1117] border border-[#21262d] rounded-none p-4 font-mono text-xs text-[#3fb950] flex-1 overflow-y-auto max-h-[350px] leading-relaxed">
                  {terminalLogs.map((log, i) => (
                    <div key={i} className="whitespace-pre-wrap">
                      {log.startsWith("$") ? (
                        <span className="text-[#00d4ff] font-semibold">{log}</span>
                      ) : log.includes("DFC — Compression Report") || log.includes("┌──") || log.includes("├──") || log.includes("└──") || log.includes("│") ? (
                        <span className="text-[#c9d1d9] font-medium">{log}</span>
                      ) : log.includes("[ERR]") || log.toLowerCase().includes("error") ? (
                        <span className="text-red-400">{log}</span>
                      ) : (
                        log
                      )}
                    </div>
                  ))}
                  <div ref={terminalEndRef} />
                </div>
              </div>

              {/* Box E: Decoders Decompress & Verification tools */}
              <div className="bg-[#161b22] border border-[#21262d] rounded-none shadow-lg p-5">
                <div className="flex items-center gap-2 mb-4">
                  <ShieldCheck className="w-4 h-4 text-[#3fb950]" />
                  <h3 className="font-bold text-[#f0f6fc] text-xs font-mono uppercase tracking-wider">
                    Decompress & Hash Integrity Audits
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block text-[10px] font-mono text-gray-500 uppercase tracking-wider mb-2">
                      Target Compressed Payload (.zst / .gz / .br / .xz / .bz2)
                    </label>
                    <select 
                      value={selectedCompressedPath}
                      onChange={(e) => setSelectedCompressedPath(e.target.value)}
                      className="w-full bg-[#0d1117] border border-[#21262d] rounded-none px-3 py-2 font-mono focus:outline-none focus:border-[#3fb950]"
                    >
                      <option value="">- Scan missing -</option>
                      {files.compressed.map(f => (
                        <option key={f.path} value={f.path}>{f.name} ({(f.size / 1024).toFixed(2)} KB)</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-end gap-2 text-xs">
                    <button
                      disabled={actionInProgress || !selectedCompressedPath}
                      onClick={handleDecompress}
                      className="flex-1 bg-[#21262d] hover:bg-[#30363d] disabled:opacity-30 text-xs text-[#3fb950] border border-[#3fb950]/30 hover:border-[#3fb950] font-mono py-2 rounded-none transition font-semibold cursor-pointer"
                    >
                      DECOMPRESS
                    </button>
                    <button
                      disabled={actionInProgress || !selectedCompressedPath}
                      onClick={handleVerify}
                      className="flex-1 bg-[#21262d] hover:bg-[#30363d] disabled:opacity-30 text-xs text-[#e3b341] border border-[#e3b341]/30 hover:border-[#e3b341] font-mono py-2 rounded-none transition font-semibold cursor-pointer"
                    >
                      INTEGRITY AUDIT
                    </button>
                  </div>
                </div>
              </div>


              {/* Box F: Dictionary training */}
              <div className="bg-[#161b22] border border-[#21262d] rounded-none shadow-lg p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-[#e3b341]" />
                    <h3 className="font-bold text-[#f0f6fc] text-xs font-mono uppercase tracking-wider">
                      Zstd Dictionary training Sandbox
                    </h3>
                  </div>
                  <span className="text-[10px] font-mono text-[#e3b341] bg-[#e3b341]/10 px-2 py-0.5 rounded-none border border-[#e3b341]/20">
                    OPTIONAL ZSTD SPEC
                  </span>
                </div>
                <p className="text-gray-400 text-xs mb-4">
                  Train adaptive zstd dictionary models from your corpus directory to optimize compression sizes of repetitive payloads (e.g. log formats or structured schemas).
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs mb-4">
                  <div>
                    <label className="block text-[10px] font-mono text-gray-500 uppercase tracking-wider mb-1">
                      Glob training Candidate Selector
                    </label>
                    <input 
                      type="text" 
                      value={dictGlob}
                      onChange={(e) => setDictGlob(e.target.value)}
                      className="w-full bg-[#0d1117] border border-[#21262d] rounded-none px-3 py-1.5 focus:outline-none focus:border-[#e3b341] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-gray-500 uppercase tracking-wider mb-1">
                      Target Dictionary Size (Bytes)
                    </label>
                    <input 
                      type="number" 
                      value={dictSize}
                      onChange={(e) => setDictSize(parseInt(e.target.value) || 114688)}
                      className="w-full bg-[#0d1117] border border-[#21262d] rounded-none px-3 py-1.5 focus:outline-none focus:border-[#e3b341] font-mono"
                    />
                  </div>
                </div>

                <button
                  disabled={trainingDict}
                  onClick={handleTrainDict}
                  className="w-full bg-[#21262d] hover:bg-[#30363d] disabled:opacity-40 select-none text-xs text-[#e3b341] border border-[#e3b341]/30 hover:border-[#e3b341] font-mono font-semibold py-2 rounded-none transition cursor-pointer"
                >
                  {trainingDict ? "COLLECTING SAMPLES & TRAINING..." : "TRAIN ZSTD DICTIONARY MODEL (.dict)"}
                </button>
              </div>

            </div>

          </div>
        )}

        {/* ==================== ACTIVE VIEW: DYNAMIC DASHBOARD HTML ==================== */}
        {activeTab === "dashboard" && (
          <div className="flex flex-col gap-5 h-[75vh]">
            <div className="bg-[#161b22] border border-[#21262d] rounded-none shadow-lg p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h3 className="font-bold text-sm text-[#f0f6fc] font-mono uppercase tracking-wider">Generated Outputs Visual Analytics Dashboard</h3>
                <p className="text-gray-400 text-xs"> This tab embeds <code className="text-xs bg-[#0d1117] px-1 py-0.5 rounded-none text-[#00d4ff]">/outputs/report.html</code> generated dynamically by the compression engine after batch/standalone operations.</p>
              </div>
              <a 
                href="/api/report/html" 
                target="_blank" 
                className="bg-[#21262d] hover:bg-[#30363d] text-xs font-mono px-4 py-2 border border-[#30363d] rounded-none cursor-pointer text-[#00d4ff]"
              >
                OPEN NEW TAB ↗
              </a>
            </div>

            <div className="flex-1 bg-[#161b22] border border-[#21262d] rounded-none overflow-hidden relative shadow-lg">
              <iframe 
                src="/api/report/html" 
                title="DFC Analytics Dashboard" 
                className="w-full h-full border-0"
              />
            </div>
          </div>
        )}

        {/* ==================== ACTIVE VIEW: SYSTEMS ARCHITECTURE BLOCK ==================== */}
        {activeTab === "architecture" && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            
            {/* LEFT 4 COLS: QUICK COMPONENT NOTES */}
            <div className="md:col-span-4 flex flex-col gap-6 font-mono text-xs">
              
              <div className="bg-[#161b22] border border-[#21262d] rounded-none shadow-lg p-5">
                <h4 className="text-xs uppercase font-bold text-[#00d4ff] pb-2 border-b border-[#21262d] mb-4 tracking-wider">
                  Pipeline Dataclass (Strategy)
                </h4>
                <div className="space-y-4">
                  <div>
                    <span className="text-[#f66f28] font-bold">codec</span>: <span className="text-gray-400">gz, bz2, xz, zstd, br, store</span>
                    <p className="text-[11px] text-gray-500 font-sans mt-1">Assigned codec algorithm computed by Detector statistics mapping heuristics.</p>
                  </div>
                  <div>
                    <span className="text-[#f66f28] font-bold">level</span>: <span className="text-gray-400">1 to 11 value thresholds</span>
                    <p className="text-[11px] text-gray-500 font-sans mt-1">Intensity quality slider. Text profiles get quality 8; fast gets 3; max gets 7.</p>
                  </div>
                  <div>
                    <span className="text-[#f66f28] font-bold">chunk</span>: <span className="text-gray-400">byte boundary offsets</span>
                    <p className="text-[11px] text-gray-500 font-sans mt-1">Fixed memory buffer chunking. 4MB for logs, 1MB fallback sizes.</p>
                  </div>
                  <div>
                    <span className="text-[#f66f28] font-bold">store</span>: <span className="text-gray-400">True | False</span>
                    <p className="text-[11px] text-gray-500 font-sans mt-1">Bypasses CPU algorithms and zips as native duplicate copies if payload is already optimized.</p>
                  </div>
                </div>
              </div>

              <div className="bg-[#161b22] border border-[#21262d] rounded-none shadow-lg p-5">
                <h4 className="text-xs uppercase font-bold text-[#3fb950] pb-2 border-b border-[#21262d] mb-4 tracking-wider">
                  Formula Explanations
                </h4>
                <div className="space-y-4 font-sans">
                  <div>
                    <span className="font-mono text-[#3fb950] font-semibold text-xs text-wrap break-all block mb-2">Shannon Entropy: H(X) = -Σ p(x) * log₂(p(x))</span>
                    <p className="text-[11px] text-gray-400 leading-relaxed">Computes randomness per byte frequencies. Compact texts sit between H=3.5 to H=5.2. Highly scrambled compressed binaries (or cryptographic blobs) sit at H=7.85 and above.</p>
                  </div>
                  <div>
                    <span className="font-mono text-[#3fb950] font-semibold text-xs block mb-2">Compression Ratio = OutBytes / OriginalBytes</span>
                    <p className="text-[11px] text-gray-400">The proportion remaining. 0.127 indicates only 12.7% of physical space remains required.</p>
                  </div>
                  <div>
                    <span className="font-mono text-[#3fb950] font-semibold text-xs block mb-2">Space Savings = (1.0 - Ratio) * 100%</span>
                    <p className="text-[11px] text-gray-400">Space percentage reclaimed from storage arrays.</p>
                  </div>
                </div>
              </div>

            </div>

            {/* RIGHT 8 COLS: FORMULAS AND MAIN DIAGRAM LAYOUT */}
            <div className="md:col-span-8 bg-[#161b22] border border-[#21262d] rounded-none shadow-lg p-6">
              <h3 className="font-bold text-[#f0f6fc] text-sm mb-4 font-mono uppercase tracking-wider">SYSTEM PIPELINE SPECIFICATION BLUEPRINT</h3>
              
              <div className="bg-[#0d1117] border border-[#21262d] rounded-none p-5 font-mono text-xs overflow-x-auto leading-relaxed mb-6">
                <pre>{`Target Input File Directory (e.g. input_files/logs.txt)
        │
        ▼
 streams ┌──────────────┐
 stream  │   Detector   │ ◄─── ReadMagicBytes() [Gzip, Bzip2, Xz, Zstd, JPEG, PNG]
 inputs  └──────┬───────┘ ◄─── SampleEntropy() [Compute distribution byte ratios]
        │
        ▼
  ┌──────────────┐     choose_strategy(MIME, H(X), text_ratio)
  │   Strategy   ├───────────────────► Instantiates custom Plan dataclass:
  └──────┬───────┘                     • Plan(codec, chunk, quality_level, store)
         │
         ▼
  ┌──────────────┐     Streams payload block-by-block with Constant memory O(1)
  │  Compressor  ├───────────────────► Outputs compressed payload (.zst,.br,.gz...)
  └──────┬───────┘
         │
         ▼
  ┌──────────────┐     SHA-256 Checksum stream verification round-trip
  │   Verifier   ├───────────────────► Creates secure traces (.dfc.json manifest)
  └──────┬───────┘
         │
         ▼
  ┌──────────────┐
  │  Visualizer  ├───────────────────► Compiles report metrics outputs/report.html
  └──────────────┘`}</pre>
              </div>

              <h4 className="font-mono text-xs uppercase font-bold text-[#00d4ff] mb-3 border-b border-[#21262d] pb-2 tracking-wider">
                Memory Chunk Efficiency Details
              </h4>
              <p className="text-gray-300 text-xs leading-relaxed mb-4">
                Systems utilities dealing with cloud deployments or container structures cannot load massive multi-gigabyte log tables entirely into memory without triggering Virtual Memory paging cascades or Out-Of-Memory (OOM) fatal kills.
              </p>
              <p className="text-gray-300 text-xs leading-relaxed font-sans">
                DFC manages this safety constraint natively. Core algorithms read chunk fragments bounded strictly between <strong>1MB and 4MB</strong> offsets, stream compiling and piping these chunks directly into disk writes. This structure keeps memory margins at <strong>O(1) constant limits</strong>, keeping performance margins identical on both high-concurrency cloud nodes and tiny ARM edge nodes.
              </p>
            </div>

          </div>
        )}

        {/* ==================== ACTIVE VIEW: CS INTERVIEW PREP DECK (10 Q&A) ==================== */}
        {activeTab === "interview" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* LEFT 4 COLS: LIST of 10 QUESTIONS */}
            <div className="lg:col-span-4 bg-[#161b22] border border-[#21262d] rounded-none shadow-lg p-4 flex flex-col gap-2 max-h-[600px] overflow-y-auto">
              <div className="pb-3 border-b border-[#21262d] mb-2 px-1">
                <h4 className="font-bold text-[#f0f6fc] text-xs font-mono uppercase tracking-wider flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#00d4ff]" />
                  Systems Interview Deck
                </h4>
                <p className="text-gray-500 text-[10px] mt-1 font-mono">Click questions below to simulate recruiter prep decks:</p>
              </div>

              {INTERVIEW_QUESTIONS.map((qa) => (
                <button
                  key={qa.id}
                  onClick={() => { setSelectedQA(qa.id); }}
                  className={`w-full text-left p-3 rounded-none font-mono text-xs border transition flex items-start gap-2 cursor-pointer ${
                    selectedQA === qa.id 
                      ? "bg-[#00d4ff]/10 border-[#00d4ff]/40 text-[#00d4ff]" 
                      : "bg-[#0d1117]/30 border-transparent text-gray-400 hover:bg-[#21262d]/50 hover:text-gray-200"
                  }`}
                >
                  <span className="font-bold text-[#00d4ff]/80">Q{qa.id}.</span>
                  <span className="line-clamp-2 leading-relaxed">{qa.question}</span>
                </button>
              ))}
            </div>

            {/* RIGHT 8 COLS: ANSWERS WITH REVEAL SWITCHER */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              
              {/* Question card */}
              <div className="bg-[#161b22] border border-[#21262d] rounded-none shadow-lg p-6">
                <div className="flex items-center gap-2 font-mono text-xs text-[#00d4ff] mb-3">
                  <HelpCircle className="w-4 h-4" />
                  <span className="font-semibold tracking-wider">ACTIVE QUESTION STUDY MODULE</span>
                </div>
                <h2 className="text-lg font-bold text-[#f0f6fc] tracking-tight leading-snug font-mono uppercase">
                  {INTERVIEW_QUESTIONS[selectedQA - 1].question}
                </h2>
              </div>

              {/* Reveal Switcher tabs & description */}
              <div className="bg-[#161b22] border border-[#21262d] rounded-none shadow-lg p-6">
                <div className="flex border-b border-[#21262d] mb-5">
                  <button
                    onClick={() => setRevealMode("tech")}
                    className={`px-5 py-2 text-xs font-mono font-bold border-b-2 transition cursor-pointer ${
                      revealMode === "tech" 
                        ? "border-[#00d4ff] text-[#00d4ff]" 
                        : "border-transparent text-gray-500 hover:text-gray-300"
                    }`}
                  >
                    🚧 DEEP TECHNICAL EXPLANATION 
                  </button>
                  <button
                    onClick={() => setRevealMode("hr")}
                    className={`px-5 py-2 text-xs font-mono font-bold border-b-2 transition cursor-pointer ${
                      revealMode === "hr" 
                        ? "border-[#3fb950] text-[#3fb950]" 
                        : "border-transparent text-gray-500 hover:text-gray-300"
                    }`}
                  >
                    💬 HIGH-LEVEL CONVERSATIONAL (HR)
                  </button>
                </div>

                <div className="rounded-none p-5 font-sans leading-relaxed tracking-wide text-sm bg-[#0d1117] text-gray-200 border border-[#21262d]">
                  {revealMode === "tech" ? (
                    <div>
                      <div className="flex gap-2 mb-3 flex-wrap">
                        <span className="bg-[#00d4ff]/10 text-[#00d4ff] border border-[#00d4ff]/20 text-[10px] uppercase font-mono px-2 py-0.5 rounded-none font-bold">Algorithms Spec</span>
                        <span className="bg-[#00d4ff]/10 text-[#00d4ff] border border-[#00d4ff]/20 text-[10px] uppercase font-mono px-2 py-0.5 rounded-none font-bold">O(1) Memory Stream</span>
                        <span className="bg-[#00d4ff]/10 text-[#00d4ff] border border-[#00d4ff]/20 text-[10px] uppercase font-mono px-2 py-0.5 rounded-none font-bold">Shannon Entropy</span>
                      </div>
                      <p className="text-gray-300 leading-relaxed text-sm whitespace-pre-wrap">{INTERVIEW_QUESTIONS[selectedQA - 1].techAnswer}</p>
                    </div>
                  ) : (
                    <div>
                      <div className="flex gap-2 mb-3 flex-wrap">
                        <span className="bg-[#3fb950]/10 text-[#3fb950] border border-[#3fb950]/20 text-[10px] uppercase font-mono px-2 py-0.5 rounded-none font-bold">Portfolio pitch</span>
                        <span className="bg-[#3fb950]/10 text-[#3fb950] border border-[#3fb950]/20 text-[10px] uppercase font-mono px-2 py-0.5 rounded-none font-bold">Value Statement</span>
                      </div>
                      <p className="text-gray-300 leading-relaxed text-sm whitespace-pre-wrap">{INTERVIEW_QUESTIONS[selectedQA - 1].hrAnswer}</p>
                    </div>
                  )}
                </div>
              </div>

            </div>

          </div>
        )}

        {/* ==================== ACTIVE VIEW: GITHUB PROOF-OF-WORK GUIDE ==================== */}
        {activeTab === "github" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* LEFT 8 COLS: FOLDER SCHEMA AND STUDY ITEMS */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              
              <div className="bg-[#161b22] border border-[#21262d] rounded-none shadow-lg p-6">
                <h3 className="font-bold text-[#f0f6fc] text-sm mb-4 flex items-center gap-2 font-mono uppercase tracking-wider">
                  <Github className="w-5 h-5 text-gray-300" />
                  GitHub Proof-of-Work Portfolio Polish Setup
                </h3>
                <p className="text-gray-300 text-xs mb-4 leading-relaxed font-sans">
                  To turn this project into a top-tier recruiter magnet and showcase your backend software developer / DSA credentials, follow this systematic build guide:
                </p>

                <div className="space-y-4 text-xs font-mono">
                  
                  <div className="bg-[#0d1117] border border-[#21262d] p-4 rounded-none">
                    <span className="font-bold text-[#00d4ff] block mb-1">1. CREATE A STUNNING GITHUB REPO</span>
                    <span className="text-gray-400 block mb-2 leading-relaxed">Choose a descriptive, professional repository title to gain immediate traction:</span>
                    <ul className="list-disc pl-5 space-y-1 text-gray-300 leading-relaxed font-sans">
                      <li><strong>Recommended Repo Title:</strong> <code className="bg-[#21262d] text-[#00d4ff] px-1.5 py-0.5 rounded-none border border-[#2b313a]">dynamic-file-compression-utility</code></li>
                      <li><strong>Description:</strong> "A content-aware lossless compression system utilizing Shannon Entropy heuristics and chunked socket piping. Supports zstd, brotli, gzip, bz2 and lzma."</li>
                      <li><strong>GitHub Tags:</strong> <code className="bg-[#21262d]/70 text-gray-300 px-1.5 py-0.5 rounded-none ml-1">data-structures-and-algorithms</code>, <code className="bg-[#21262d]/70 text-gray-300 px-1.5 py-0.5 rounded-none ml-1">compression-algorithms</code>, <code className="bg-[#21262d]/70 text-gray-300 px-1.5 py-0.5 rounded-none ml-1">python-systems</code>, <code className="bg-[#21262d]/70 text-gray-300 px-1.5 py-0.5 rounded-none ml-1">shannon-entropy</code></li>
                    </ul>
                  </div>

                  <div className="bg-[#0d1117] border border-[#21262d] p-4 rounded-none">
                    <span className="font-bold text-[#3fb950] block mb-1">2. DAY-BY-DAY DEVELOPER COMMIT PIPELINE</span>
                    <span className="text-gray-400 block mb-2">Showcase high-standard code progression practices using clean commit messages:</span>
                    <div className="space-y-2 font-mono text-[11px] leading-relaxed select-all">
                      <div>
                        <span className="text-gray-500">Day 1 [Detector]:</span> <code className="bg-[#21262d] text-[#3fb950] px-1.5 py-0.5 rounded-none border border-[#2b313a] select-all">feat: file type detection and entropy sampling</code>
                      </div>
                      <div>
                        <span className="text-gray-500">Day 2 [Strategy]:</span> <code className="bg-[#21262d] text-[#3fb950] px-1.5 py-0.5 rounded-none border border-[#2b313a] select-all">feat: codec strategy selection with mode support</code>
                      </div>
                      <div>
                        <span className="text-gray-500">Day 3 [Compress]:</span> <code className="bg-[#21262d] text-[#3fb950] px-1.5 py-0.5 rounded-none border border-[#2b313a] select-all">feat: streaming compressors with manifest output</code>
                      </div>
                      <div>
                        <span className="text-gray-500">Day 4 [Verify]:  </span> <code className="bg-[#21262d] text-[#3fb950] px-1.5 py-0.5 rounded-none border border-[#2b313a] select-all">feat: SHA-256 round-trip verification and CLI</code>
                      </div>
                      <div>
                        <span className="text-gray-500">Day 5 [Archive]: </span> <code className="bg-[#21262d] text-[#3fb950] px-1.5 py-0.5 rounded-none border border-[#2b313a] select-all">feat: folder archive mode and HTML report output</code>
                      </div>
                      <div>
                        <span className="text-gray-500">Day 6 [Docs]:    </span> <code className="bg-[#21262d] text-[#3fb950] px-1.5 py-0.5 rounded-none border border-[#2b313a] select-all">docs: full README, sample outputs, interview prep</code>
                      </div>
                    </div>
                  </div>

                </div>
              </div>

            </div>

            {/* RIGHT 4 COLS: RECRUITER CHECKLIST CARD */}
            <div className="lg:col-span-4 bg-[#161b22] border border-[#21262d] rounded-none shadow-lg p-5">
              <h4 className="font-bold text-xs font-mono uppercase text-[#00d4ff] mb-4 pb-2 border-b border-[#21262d] tracking-wider">
                Recruiter Proof Checklist
              </h4>
              <p className="text-gray-300 text-xs mb-4 leading-relaxed font-sans">
                Take screenshots of these visual terminal states inside DFC, and upload them onto your GitHub README folder to prove execution:
              </p>

              <div className="space-y-3 font-mono text-[11px]">
                <div className="flex items-start gap-2.5">
                  <input type="checkbox" defaultChecked className="mt-0.5 accent-[#00d4ff]" />
                  <div>
                    <span className="text-gray-200 font-semibold block">Full Folder Structure Sizing</span>
                    <span className="text-gray-500 block">Screenshot showing pristine alignment of input/compressed directory scopes.</span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <input type="checkbox" defaultChecked className="mt-0.5 accent-[#00d4ff]" />
                  <div>
                    <span className="text-gray-200 font-semibold block">Printeractive CLI Box Card</span>
                    <span className="text-gray-500 block">Snip of the ASCII report table printed to console after raw compression commands.</span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <input type="checkbox" defaultChecked className="mt-0.5 accent-[#00d4ff]" />
                  <div>
                    <span className="text-gray-200 font-semibold block">Audit JSON manifests</span>
                    <span className="text-gray-500 block">Copy of .dfc.json files showing SHA-256 validation keys and timing speeds.</span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <input type="checkbox" defaultChecked className="mt-0.5 accent-[#00d4ff]" />
                  <div>
                    <span className="text-gray-200 font-semibold block">Visual Gauge Dashboards</span>
                    <span className="text-gray-500 block">The inline generated index page showcasing CSS bars, and the SVG aggregate gauge.</span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <input type="checkbox" defaultChecked className="mt-0.5 accent-[#00d4ff]" />
                  <div>
                    <span className="text-gray-200 font-semibold block">Tested OK checks</span>
                    <span className="text-gray-500 block">Consoles output verify block showing Cryptographic green validation success symbols.</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        )}

      </main>

      {/* 5. Footer Display */}
      <footer className="mt-auto border-t border-[#21262d] bg-[#161b22]/40 text-center py-6 text-xs text-gray-500 font-mono">
        <p>Built with Google AI Studio & Antigravity - Premium CS Portfolio DSA Edition</p>
        <p className="mt-1.5 text-gray-600">Pure Python subcommands pipeline backed by TypeScript Node routing services.</p>
      </footer>

    </div>
  );
}
