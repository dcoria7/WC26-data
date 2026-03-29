'use client';

import { useState } from 'react';

type RunKey = 'prematches' | 'build_wc26' | 'matches' | 'groups';

type RunResult = {
  ok: boolean;
  exitCode: number;
  stdoutTail?: string;
  stderrTail?: string;
  error?: string;
};

const endpointByKey: Record<RunKey, string> = {
  prematches: '/api/run-import-prematches',
  build_wc26: '/api/run-build-wc26',
  matches: '/api/run-import-matches',
  groups: '/api/run-import-groups',
};

export default function ImportActions({ onRefresh }: { onRefresh: () => void }) {
  const [runningKey, setRunningKey] = useState<RunKey | null>(null);
  const [last, setLast] = useState<{ key: RunKey; result: RunResult } | null>(null);
  const publicToken = process.env.NEXT_PUBLIC_ADMIN_IMPORT_TOKEN;
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  async function run(key: RunKey) {
    setRunningKey(key);
    setLast(null);
    try {
      const headers: Record<string, string> = {};
      if (publicToken) headers['x-admin-run-token'] = publicToken;

      const res = await fetch(endpointByKey[key], { method: 'POST', headers });
      const data = (await res.json()) as RunResult;
      setLast({ key, result: data });

      if (res.ok && data.ok) {
        onRefresh();
      }
    } catch (e: unknown) {
      setLast({
        key,
        result: { ok: false, exitCode: 1, error: (e as Error).message ?? String(e) },
      });
    } finally {
      setRunningKey(null);
    }
  }

  async function syncLocalFromFirebase() {
    try {
      setSyncStatus('Sincronizando Firebase → Local…');
      const headers: Record<string, string> = { 'content-type': 'application/json' };
      if (publicToken) headers['x-admin-run-token'] = publicToken;

      const res = await fetch('/api/sync-local-from-firestore', {
        method: 'POST',
        headers,
        body: JSON.stringify({ target: 'all' }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string; written?: Array<{ file: string; count?: number }> };
      if (!res.ok || !data.ok) throw new Error(data.error ?? 'Error sincronizando');

      const summary = (data.written ?? [])
        .map((w) => `${w.file}${typeof w.count === 'number' ? ` (${w.count})` : ''}`)
        .join(', ');
      setSyncStatus(`Listo: ${summary}`);
    } catch (e: unknown) {
      setSyncStatus(`Error: ${(e as Error).message ?? String(e)}`);
    }
  }

  const labelByKey: Record<RunKey, string> = {
    prematches: 'import_prematches.py',
    build_wc26: 'build_wc26_tournament_data.py',
    matches: 'import_matches.py',
    groups: 'import_groups.py',
  };

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-bold text-sm text-white/80">Acciones (1 click)</h2>
        {runningKey ? <div className="text-xs text-white/30">Ejecutando: {labelByKey[runningKey]}</div> : null}
      </div>

      <div className="flex gap-2 flex-wrap">
        {(
          [
            ['prematches', 'Importar Pre-Matches'],
            ['build_wc26', 'Generar JSON Mundial'],
            ['matches', 'Importar Matches'],
            ['groups', 'Importar Groups'],
          ] as Array<[RunKey, string]>
        ).map(([key, btnLabel]) => (
          <button
            key={key}
            onClick={() => run(key)}
            disabled={runningKey !== null}
            className="px-4 py-2 rounded-xl border border-white/10 text-white/70 hover:border-white/25 hover:text-white/90 text-sm transition-all disabled:opacity-40"
            style={{ cursor: runningKey !== null ? 'not-allowed' : 'pointer' }}
            type="button"
          >
            {btnLabel}
          </button>
        ))}
        <button
          onClick={syncLocalFromFirebase}
          disabled={runningKey !== null}
          className="px-4 py-2 rounded-xl border border-white/10 text-white/70 hover:border-white/25 hover:text-white/90 text-sm transition-all disabled:opacity-40"
          style={{ cursor: runningKey !== null ? 'not-allowed' : 'pointer' }}
          type="button"
          title="Escribe los JSON locales desde lo que está en Firestore"
        >
          Sincronizar Firebase → Local
        </button>
      </div>

      {syncStatus ? (
        <div className="mt-3 text-xs text-white/40">{syncStatus}</div>
      ) : null}

      {last && (
        <div className="mt-4 p-3 rounded-xl border border-white/10 bg-white/5 text-xs">
          <div className={`font-semibold ${last.result.ok ? 'text-green-300' : 'text-red-300'}`}>
            {last.result.ok ? 'OK' : 'ERROR'}: {labelByKey[last.key]} (exitCode: {last.result.exitCode})
          </div>
          {last.result.error ? <div className="mt-1 text-white/70">{last.result.error}</div> : null}
          {last.result.stdoutTail ? (
            <div className="mt-2">
              <div className="text-white/50">stdout (tail):</div>
              <pre className="whitespace-pre-wrap break-words mt-1 text-white/70 max-h-48 overflow-auto">
                {last.result.stdoutTail}
              </pre>
            </div>
          ) : null}
          {last.result.stderrTail ? (
            <div className="mt-2">
              <div className="text-white/50">stderr (tail):</div>
              <pre className="whitespace-pre-wrap break-words mt-1 text-white/70 max-h-48 overflow-auto">
                {last.result.stderrTail}
              </pre>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

