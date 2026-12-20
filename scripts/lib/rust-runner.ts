import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { CompilerError } from '../../src/lib/generated.ts';
import { parseDiagnostics } from './diagnostics.ts';

const RUST_DIR = new URL('../../rust/', import.meta.url).pathname;
const RUN_TIMEOUT_MS = 2000;
const MAX_OUTPUT_BYTES = 1024 * 1024;

export interface CommandResult {
  ok: boolean;
  timedOut: boolean;
  stdout: string;
  stderr: string;
}

export function run(
  command: string,
  args: string[],
  options: { cwd?: string; input?: string; timeout?: number; env?: Record<string, string> } = {},
): Promise<CommandResult> {
  return new Promise((resolve, reject) => {
    const child = execFile(
      command,
      args,
      {
        cwd: options.cwd ?? RUST_DIR,
        timeout: options.timeout ?? 0,
        maxBuffer: MAX_OUTPUT_BYTES,
        env: { ...process.env, ...options.env },
      },
      (error, stdout, stderr) => {
        if (error && 'code' in error && error.code === 'ENOENT') {
          reject(new Error(`No encuentro "${command}". Instala Rust: https://rust-lang.org/tools/install/`));
          return;
        }
        resolve({ ok: !error, timedOut: Boolean(error?.killed), stdout, stderr });
      },
    );
    // El programa puede acabar sin leer la entrada: cerrar la tubería entonces no es un fallo.
    child.stdin?.on('error', () => {});
    child.stdin?.end(options.input ?? '');
  });
}

export interface CompileResult {
  compiles: boolean;
  timedOut: boolean;
  runtimeOk: boolean;
  stdout: string;
  errors: CompilerError[];
  warnings: string[];
}

/** Compila un programa de un solo fichero y, si puede, lo ejecuta. */
export async function compileAndRun(code: string): Promise<CompileResult> {
  const dir = await mkdtemp(join(tmpdir(), 'rustn-dungeons-'));
  try {
    await mkdir(join(dir, 'src'));
    await writeFile(join(dir, 'src/main.rs'), `${code}\n`);
    const build = await run('rustc', ['--edition', '2024', '--error-format=json', '-o', 'game', 'src/main.rs'], {
      cwd: dir,
      env: { RUSTUP_TOOLCHAIN: await toolchain() },
    });
    const { errors, warnings } = parseDiagnostics(build.stderr);
    if (!build.ok) {
      if (errors.length === 0) throw new Error(`rustc falló sin diagnóstico:\n${build.stderr}`);
      return { compiles: false, timedOut: false, runtimeOk: false, stdout: '', errors, warnings };
    }
    const program = await run(join(dir, 'game'), [], { cwd: dir, timeout: RUN_TIMEOUT_MS });
    return {
      compiles: true,
      timedOut: program.timedOut,
      runtimeOk: program.ok,
      stdout: program.stdout.trimEnd(),
      errors: [],
      warnings,
    };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

let toolchainPromise: Promise<string> | undefined;
/** Los snippets se compilan fuera del repo: hay que pasarles la toolchain de rust-toolchain.toml. */
function toolchain(): Promise<string> {
  toolchainPromise ??= run('rustup', ['show', 'active-toolchain']).then((r) => r.stdout.split(' ')[0] ?? '');
  return toolchainPromise;
}
