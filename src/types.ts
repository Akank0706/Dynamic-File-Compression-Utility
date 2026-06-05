export interface DfcFile {
  name: string;
  folder: string;
  path: string;
  size: number;
  mtime: string;
  isFolder: boolean;
}

export interface FileGroup {
  input: DfcFile[];
  compressed: DfcFile[];
  decompressed: DfcFile[];
  outputs: DfcFile[];
}

export interface CompressionPlan {
  codec: string;
  level: number;
  chunk: number;
  threads: number;
  store: boolean;
  dict_id: string | null;
  reason: string;
}

export interface DfcManifest {
  source: string;
  output: string;
  codec: string;
  level: number;
  chunk: number;
  dict_id: string | null;
  sha256: string;
  orig_bytes: number;
  out_bytes: number;
  ratio: number;
  savings_pct: number;
  elapsed_sec: number;
  throughput_mbps: number;
}

export interface ActionOutcome {
  success: boolean;
  command: string;
  stdout: string;
  stderr: string;
  manifest?: DfcManifest;
  destPath?: string;
  dictFile?: string;
}

export interface InterviewQA {
  id: number;
  question: string;
  hrAnswer: string;
  techAnswer: string;
}
