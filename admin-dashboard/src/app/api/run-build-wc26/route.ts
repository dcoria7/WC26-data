import { NextResponse } from 'next/server';
import { spawn } from 'child_process';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

function getRepoRoot() {
  return join(__dirname, '../../../../../');
}

function appendTail(prev: string, chunk: string, maxChars: number) {
  const next = prev + chunk;
  return next.length > maxChars ? next.slice(next.length - maxChars) : next;
}

function requireTokenIfProd(req: Request): boolean {
  const nodeEnv = process.env.NODE_ENV;
  const expected = process.env.ADMIN_IMPORT_TOKEN;
  if (nodeEnv !== 'production') return true;
  if (!expected) return false;
  const provided = req.headers.get('x-admin-run-token');
  return provided === expected;
}

async function runPython(scriptFile: string) {
  const repoRoot = getRepoRoot();

  return await new Promise<{ exitCode: number; stdoutTail: string; stderrTail: string }>((resolve, reject) => {
    const child = spawn('python3', [scriptFile], {
      cwd: repoRoot,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdoutTail = '';
    let stderrTail = '';
    const MAX = 12000;

    child.stdout?.on('data', (d) => {
      stdoutTail = appendTail(stdoutTail, d.toString('utf8'), MAX);
    });
    child.stderr?.on('data', (d) => {
      stderrTail = appendTail(stderrTail, d.toString('utf8'), MAX);
    });

    child.on('error', (err) => reject(err));

    child.on('close', (code) => {
      resolve({
        exitCode: code ?? 1,
        stdoutTail,
        stderrTail,
      });
    });
  });
}

export async function POST(req: Request) {
  if (!requireTokenIfProd(req)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 403 });
  }

  try {
    const result = await runPython('build_wc26_tournament_data.py');
    return NextResponse.json({
      ok: result.exitCode === 0,
      exitCode: result.exitCode,
      stdoutTail: result.stdoutTail,
      stderrTail: result.stderrTail,
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json(
      {
        ok: false,
        exitCode: 1,
        stdoutTail: '',
        stderrTail: msg,
      },
      { status: 500 },
    );
  }
}

