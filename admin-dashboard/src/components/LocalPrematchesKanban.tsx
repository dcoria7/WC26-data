'use client';

import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { Match } from '@/lib/types';

type KanbanColumns = {
  recent: Match[];
  upcoming: Match[];
  undated: Match[];
};

export default function LocalPrematchesKanban() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [columns, setColumns] = useState<KanbanColumns>({ recent: [], upcoming: [], undated: [] });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch('/api/prematches-local');
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error ?? 'Error cargando kanban local');

        if (!cancelled) setColumns(data.columns as KanbanColumns);
      } catch (e: unknown) {
        if (!cancelled) setError((e as Error).message ?? String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-bold text-sm text-white/80">Kanban local (JSON)</h2>
        <div className="text-xs text-white/30">
          {loading ? 'Cargando…' : `${columns.recent.length + columns.upcoming.length + columns.undated.length} partidos`}
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-white/30 text-sm">Cargando kanban local…</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <Column title={`Recientes (${columns.recent.length})`} subtitle="<= hoy" color="blue">
            {columns.recent.map((m) => (
              <Row key={m.id} match={m} />
            ))}
          </Column>

          <Column title={`Próximos (${columns.upcoming.length})`} subtitle="> hoy" color="indigo">
            {columns.upcoming.map((m) => (
              <Row key={m.id} match={m} />
            ))}
          </Column>

          <Column title={`Sin fecha (${columns.undated.length})`} subtitle="Por confirmar" color="gray">
            {columns.undated.map((m) => (
              <Row key={m.id} match={m} />
            ))}
          </Column>
        </div>
      )}
    </div>
  );
}

function Column({
  title,
  subtitle,
  color,
  children,
}: {
  title: string;
  subtitle: string;
  color: 'blue' | 'indigo' | 'gray';
  children: ReactNode;
}) {
  const border =
    color === 'blue'
      ? 'border-blue-400/20'
      : color === 'indigo'
        ? 'border-indigo-400/20'
        : 'border-white/10';
  const bg =
    color === 'blue'
      ? 'bg-blue-400/5'
      : color === 'indigo'
        ? 'bg-indigo-400/5'
        : 'bg-white/5';

  return (
    <div className={`rounded-2xl border ${border} ${bg} p-3`}>
      <div className="mb-2">
        <div className="flex items-center gap-2">
          <div className="font-bold text-xs text-white/90">{title}</div>
          <div className="text-xs text-white/30">({subtitle})</div>
        </div>
      </div>
      <div className="space-y-2 max-h-[520px] overflow-auto pr-1">{children}</div>
    </div>
  );
}

function Row({ match }: { match: Match }) {
  const dateLabel = match.date === 'Por confirmar' ? 'Por confirmar' : match.date;
  const phaseLabel = match.phase ? `${match.phase}/${match.groupId}` : match.groupId;

  return (
    <div className="p-2 rounded-xl bg-white/5 border border-white/10">
      <div className="text-[11px] text-white/60 leading-tight">{dateLabel}</div>
      <div className="text-xs text-white/90 font-semibold leading-tight">
        {match.homeTeam} vs {match.awayTeam}
      </div>
      <div className="text-[10px] text-white/30 leading-tight">{phaseLabel}</div>
    </div>
  );
}

