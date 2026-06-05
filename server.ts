import express from "express";
import path from "path";
import fs from "fs";
import { exec } from "child_process";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Use JSON and Text body parsers
  app.use(express.json());
  app.use(express.text({ limit: "10mb" }));

  // Helper: Run shell commands with promise-based resolution
  function runCommand(cmd: string): Promise<{ stdout: string; stderr: string; code: number }> {
    return new Promise((resolve) => {
      exec(cmd, (error, stdout, stderr) => {
        resolve({
          stdout: stdout || "",
          stderr: stderr || "",
          code: error ? error.code || 1 : 0,
        });
      });
    });
  }

  // Create workspace directories if they do not exist
  const dirs = ["input_files", "compressed_files", "decompressed_files", "outputs"];
  dirs.forEach(d => {
    const p = path.join(process.cwd(), d);
    if (!fs.existsSync(p)) {
      fs.mkdirSync(p, { recursive: true });
    }
  });

  // Pre-seed sample files for every heuristic profile/section
  const samples = [
    {
      name: "web_server_logs.log",
      content: `2026-06-04T12:00:10.104Z [INFO] req_id=req-x19 auth=user_90 status=200 path=/v1/users/412 size=1022 ms=34
2026-06-04T12:00:10.512Z [INFO] req_id=req-x20 auth=user_90 status=200 path=/v1/cart/items size=450 ms=12
2026-06-04T12:00:11.002Z [WARN] req_id=req-x21 status=403 path=/admin/sys-config error="Access Denied" ms=9
2026-06-04T12:00:12.911Z [INFO] req_id=req-x22 auth=user_12 status=200 path=/v1/health_check size=42 ms=4
2026-06-04T12:00:14.349Z [ERROR] req_id=req-x23 status=500 path=/v1/checkout error="GatewayTimeoutException" ms=902
2026-06-04T12:00:15.002Z [DEBUG] thread_id=thr-4 pool_active=8 pool_idle=42 cpu_pct=9.5 memory_bytes=51980311`
    },
    {
      name: "user_database.json",
      content: JSON.stringify({
        users: [
          { id: 1, name: "Alice Peterson", roles: ["developer", "admin"], active: true, score: 98.4 },
          { id: 2, name: "Bob Jenkins", roles: ["viewer"], active: true, score: 45.2 },
          { id: 3, name: "Charlie Kovac", roles: ["editor"], active: false, score: 75.0 },
          { id: 4, name: "Diana Ross", roles: ["developer"], active: true, score: 89.1 }
        ],
        configuration: {
          engine: "zstd",
          threads_allocated: 4,
          dictionary_trained: false,
          shannon_threshold: 7.7
        }
      }, null, 2)
    },
    {
      name: "compression_jargon.txt",
      content: `repeat repeat repeat repeat repeat repeat repeat repeat repeat repeat
DATASTRUCTURES DATASTRUCTURES DATASTRUCTURES DATASTRUCTURES DATASTRUCTURES
COMPRESSION COMPRESSION COMPRESSION COMPRESSION COMPRESSION COMPRESSION
A greedy algorithm makes the local optimal choice at each step.
A greedy algorithm makes the local optimal choice at each step.
A greedy algorithm makes the local optimal choice at each step.
Huffman Coding results in a prefix-free variable-length binary system tree.
Huffman Coding results in a prefix-free variable-length binary system tree.`
    },
    {
      name: "mock_photo.png",
      // PNG header b"\x89PNG\r\n\x1A\n" followed by some dummy high compressed media bytes
      buffer: Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
        Buffer.from("IHDR_chunk_content_data_and_precompressed_pixel_bits_which_indicates_low_compression_ratio_store_bypass_safeguards")
      ])
    },
    {
      name: "encrypted_payload.bin",
      // True high-entropy random bytes to get entropy > 7.85 and text_ratio < 0.1
      buffer: Buffer.from(Array.from({ length: 4096 }, () => Math.floor(Math.random() * 256)))
    },
    {
      name: "order_history.csv",
      content: `id,timestamp,user_id,amount,payment_method,city,status
1001,2026-06-03 14:22:11,usr_9021,45.99,CreditCard,NewYork,COMPLETED
1002,2026-06-03 14:23:45,usr_1102,12.50,PayPal,SanFrancisco,COMPLETED
1003,2026-06-03 14:24:01,usr_9021,8.00,CreditCard,NewYork,REJECTED
1004,2026-06-03 14:25:29,usr_4829,120.00,BankTransfer,Boston,COMPLETED
1005,2026-06-03 14:26:50,usr_3310,25.40,PayPal,Chicago,COMPLETED
1006,2026-06-03 14:28:12,usr_1102,5.20,CreditCard,SanFrancisco,COMPLETED
1007,2026-06-03 14:30:05,usr_9021,150.00,CreditCard,NewYork,PENDING`
    },
    {
      name: "search_algorithm.js",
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
  ];

  samples.forEach(s => {
    const filePath = path.join(process.cwd(), "input_files", s.name);
    if (!fs.existsSync(filePath)) {
      if (s.buffer) {
        fs.writeFileSync(filePath, s.buffer);
      } else {
        fs.writeFileSync(filePath, s.content, "utf8");
      }
    }
  });

  // API 1: List all files in input, compressed, and decompressed folders
  app.get("/api/files", (req, res) => {
    try {
      const getDirFiles = (dirName: string) => {
        const dirPath = path.join(process.cwd(), dirName);
        if (!fs.existsSync(dirPath)) return [];
        return fs.readdirSync(dirPath)
          .filter(f => f !== ".gitkeep")
          .map(file => {
            const fp = path.join(dirPath, file);
            const stat = fs.statSync(fp);
            return {
              name: file,
              folder: dirName,
              path: `${dirName}/${file}`,
              size: stat.size,
              mtime: stat.mtime,
              isFolder: stat.isDirectory(),
            };
          });
      };

      res.json({
        input: getDirFiles("input_files"),
        compressed: getDirFiles("compressed_files"),
        decompressed: getDirFiles("decompressed_files"),
        outputs: getDirFiles("outputs"),
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // API 2: Create a new custom input file or log
  app.post("/api/files/create", (req, res) => {
    try {
      const { filename, content } = req.body;
      if (!filename || content === undefined) {
        return res.status(400).json({ error: "Missing filename or content parameter" });
      }

      // Sanitize naming conventions
      const safeName = path.basename(filename);
      const targetPath = path.join(process.cwd(), "input_files", safeName);
      
      fs.writeFileSync(targetPath, content, "utf8");
      res.json({ success: true, path: `input_files/${safeName}`, size: content.length });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // API 3: Delete database file
  app.post("/api/files/delete", (req, res) => {
    try {
      const { filePath } = req.body;
      if (!filePath) return res.status(400).json({ error: "Missing filePath" });

      const fullPath = path.join(process.cwd(), filePath);
      if (fs.existsSync(fullPath) && !fs.lstatSync(fullPath).isDirectory()) {
        fs.unlinkSync(fullPath);
        
        // Also clean up any associated .dfc.json files if applicable
        if (fs.existsSync(fullPath + ".dfc.json")) {
          fs.unlinkSync(fullPath + ".dfc.json");
        }
        return res.json({ success: true });
      }
      res.status(404).json({ error: "File not found or skip directories" });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // API 4: View file details or head lines
  app.get("/api/files/read", (req, res) => {
    try {
      const filePath = req.query.path as string;
      if (!filePath) return res.status(400).json({ error: "No path provided" });

      const fullPath = path.join(process.cwd(), filePath);
      if (!fs.existsSync(fullPath)) {
        return res.status(404).json({ error: "File not found in workspace" });
      }

      const stat = fs.statSync(fullPath);
      if (stat.size > 2 * 1024 * 1024) {
        return res.json({ content: "[File size surpasses 2MB preview limit for safety]", isBinary: true });
      }

      // Check if file is likely binary
      const buf = fs.readFileSync(fullPath);
      let isBinary = false;
      for (let i = 0; i < Math.min(buf.length, 500); i++) {
        if (buf[i] === 0) {
          isBinary = true;
          break;
        }
      }

      const content = isBinary 
        ? `[Binary file content: ${stat.size} bytes. View manifest parameters for details.]`
        : buf.toString("utf8");

      res.json({
        content,
        isBinary,
        size: stat.size,
        mime: filePath.endsWith(".json") ? "application/json" : "text/plain"
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // API 5: Execute Python Compression Engine
  app.post("/api/action/compress", async (req, res) => {
    try {
      const { sourcePath, mode } = req.body;
      if (!sourcePath) return res.status(400).json({ error: "Missing sourcePath parameter" });

      const fileName = path.basename(sourcePath);
      
      // Select best suffix for compression type
      // Our strategy matches type extension mappings
      let codecExt = ".zst"; // Default zstd
      if (mode === "max") codecExt = ".xz"; // lzma
      
      // Let's call the strategy module from Node to guess if already-compressed
      const ext = path.extname(fileName).toLowerCase();
      if ([".zst", ".br", ".gz", ".xz", ".bz2", ".zip", ".jpeg", ".jpg", ".png", ".pdf"].includes(ext)) {
        codecExt = ".store";
      }

      const destName = fileName + codecExt;
      const destPath = path.join("compressed_files", destName);

      // Invoke the DFC runner CLI!
      const command = `python3 main.py compress "${sourcePath}" --mode "${mode || "auto"}" --out "${destPath}"`;
      const result = await runCommand(command);

      // Assemble manifest
      let manifest: any = null;
      const manifestPath = path.join(process.cwd(), destPath + ".dfc.json");
      if (fs.existsSync(manifestPath)) {
        manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      }

      res.json({
        success: result.code === 0,
        command,
        stdout: result.stdout,
        stderr: result.stderr,
        code: result.code,
        manifest,
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // API 6: Execute Python Decompression Engine 
  app.post("/api/action/decompress", async (req, res) => {
    try {
      const { compressedPath } = req.body;
      if (!compressedPath) return res.status(400).json({ error: "Missing compressedPath parameter" });

      const fileName = path.basename(compressedPath);
      
      // Clean up final file suffix (e.g. log.txt.zst -> log.txt)
      const cleanedName = fileName.replace(/\.(zst|br|gz|xz|bz2|store)$/i, "");
      const destPath = path.join("decompressed_files", cleanedName);

      // Invoke decompress subcommand
      const command = `python3 main.py decompress "${compressedPath}" --out "${destPath}"`;
      const result = await runCommand(command);

      res.json({
        success: result.code === 0,
        command,
        stdout: result.stdout,
        stderr: result.stderr,
        code: result.code,
        destPath,
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // API 7: Execute Python Integrity Verification
  app.post("/api/action/verify", async (req, res) => {
    try {
      const { compressedPath } = req.body;
      if (!compressedPath) return res.status(400).json({ error: "Missing compressedPath" });

      // Manifest sits adjacent to target compressed file
      const manifestPath = `${compressedPath}.dfc.json`;
      const fullManifestPath = path.join(process.cwd(), manifestPath);

      if (!fs.existsSync(fullManifestPath)) {
        return res.status(404).json({ error: `Associated manifest file '${manifestPath}' missing. Did you compress via DFC?` });
      }

      const command = `python3 main.py verify "${manifestPath}"`;
      const result = await runCommand(command);

      res.json({
        success: result.code === 0 && result.stdout.includes("SUCCESS"),
        command,
        stdout: result.stdout,
        stderr: result.stderr
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // API 8: Execute Python Batch Compression Pipeline
  app.post("/api/action/batch", async (req, res) => {
    try {
      const { mode } = req.body;
      
      // Batch all files inside input_files directory path
      const command = `python3 main.py batch "input_files/*" --mode "${mode || "auto"}"`;
      const result = await runCommand(command);

      res.json({
        success: result.code === 0,
        command,
        stdout: result.stdout,
        stderr: result.stderr
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // API 9: Train a custom Zstd compression dictionary
  app.post("/api/action/train-dict", async (req, res) => {
    try {
      const { globPattern, size } = req.body;
      const globStr = globPattern || "input_files/*.txt";
      const byteSize = size || 114688;

      const command = `python3 main.py train-dict --glob "${globStr}" --size ${byteSize}`;
      const result = await runCommand(command);

      // Extract generated dict file details from stdout
      let dictFile = "";
      const match = result.stdout.match(/dict saved:\s+([\w\.\-]+)/i) || result.stdout.match(/dictionary trained.*:\s+([\w\.\-]+)/i);
      if (match) {
        dictFile = match[1];
      }

      res.json({
        success: result.code === 0 && !result.stdout.includes("[Error]"),
        command,
        stdout: result.stdout,
        stderr: result.stderr,
        dictFile
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // API 10: Fetch all DFC metrics manifests from compressed directory
  app.get("/api/manifests", (req, res) => {
    try {
      const dirPath = path.join(process.cwd(), "compressed_files");
      if (!fs.existsSync(dirPath)) return res.json([]);

      const files = fs.readdirSync(dirPath).filter(f => f.endsWith(".dfc.json"));
      const manifests = files.map(file => {
        try {
          return JSON.parse(fs.readFileSync(path.join(dirPath, file), "utf-8"));
        } catch {
          return null;
        }
      }).filter(Boolean);

      res.json(manifests);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // API 11: Serve static pre-compiled report HTML if it exists
  app.get("/api/report/html", (req, res) => {
    try {
      const reportPath = path.join(process.cwd(), "outputs", "report.html");
      if (fs.existsSync(reportPath)) {
        return res.send(fs.readFileSync(reportPath, "utf8"));
      }
      res.status(404).send("<div style='color:#ff5555;font-family:sans-serif;padding:30px;'>No dashboard report compilation completed. Try running a compression command to generate your outputs/report.html automatically!</div>");
    } catch (e: any) {
      res.status(500).send(`Error reading report: ${e.message}`);
    }
  });

  // Vite middleware setup for static react and bundler serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[DFC Full-Stack Server] Server booted on http://localhost:${PORT}`);
  });
}

startServer();
