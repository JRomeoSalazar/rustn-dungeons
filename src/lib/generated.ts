/** Forma de src/generated/rust.json, que escribe scripts/verify-rust.ts. */
export interface CompilerError {
  code: string;
  line: number;
  message: string;
  rendered: string;
}

export interface SnippetResult {
  code: string;
  markers: Record<string, number>;
  compiles: boolean;
  stdout: string;
  errors: CompilerError[];
}

export interface CheckpointResult {
  code: string;
  stdout: string;
}

export interface Generated {
  rustc: string;
  cargoNew: string;
  snippets: Record<string, SnippetResult>;
  checkpoints: Record<string, CheckpointResult>;
}
