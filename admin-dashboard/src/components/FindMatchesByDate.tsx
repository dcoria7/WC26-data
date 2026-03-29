'use client';

import { useState } from 'react';

type Found = { homeTeam: string; awayTeam: string; gameId: string; league: string };

type ApiResp = {
  ok: boolean;
  error?: string;
  date?: string;
  dateEs?: string;
  foundCount?: number;
  missingCount?: number;
  found?: Found[];
  missing?: Found[];
  applied?: unknown[];
};

export default function FindMatchesByDate() {
  const [date, setDate] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ApiResp | null>(null);

  async function run(apply: boolean) {
    setLoading(true);
    setData(null);
    try {
      const res = await fetch('/api/find-matches-by-date', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ date, apply }),
      });
      const json = (await res.json()) as ApiResp;
      setData(json);
    } finally {
      setLoading(false);
    }
  }

  const missing = data?.missing ?? [];

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-bold text-sm text-white/80">Buscar nuevos partidos (por día)</h2>
        {data?.dateEs ? <div className="text-xs text-white/30">{data.dateEs}</div> : null}
      </div>

      <div className="flex gap-2 flex-wrap items-center">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-indigo-400/50"
        />
        <button
          onClick={() => run(false)}
          disabled={!date || loading}
          className="px-4 py-2 rounded-xl border border-white/10 text-white/70 hover:border-white/25 hover:text-white/90 text-sm transition-all disabled:opacity-40"
          type="button"
        >
          {loading ? 'Buscando…' : 'Buscar'}
        </button>
        <button
          onClick={() => run(true)}
          disabled={!date || loading}
          className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-semibold transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-40"
          type="button"
        >
          {loading ? 'Aplicando…' : 'Agregar faltantes al JSON'}
        </button>
        {data?.foundCount !== undefined ? (
          <div className="text-xs text-white/30">
            Encontrados: {data.foundCount} · Faltantes: {data.missingCount}
          </div>
        ) : null}
      </div>

      {data?.error ? (
        <div className="mt-3 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
          {data.error}
        </div>
      ) : null}

      {missing.length > 0 ? (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
          {missing.map((m) => (
            <div key={`${m.gameId}-${m.league}`} className="p-2 rounded-xl bg-white/5 border border-white/10">
              <div className="text-xs text-white/90 font-semibold">
                {m.homeTeam} vs {m.awayTeam}
              </div>
              <div className="text-[11px] text-white/40">
                {m.league} · gameId {m.gameId}
              </div>
            </div>
          ))}
        </div>
      ) : data && data.ok ? (
        <div className="mt-3 text-sm text-white/30">No se detectaron faltantes para ese día.</div>
      ) : null}
    </div>
  );
}

