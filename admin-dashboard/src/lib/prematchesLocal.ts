import type { Match } from './types';

// Convierte "9 de junio 2026" -> Date(2026-06-09) y devuelve null si es "Por confirmar" u otro formato.
export function parseSpanishDate(dateStr: unknown): Date | null {
  if (typeof dateStr !== 'string') return null;
  const s = dateStr.trim().toLowerCase();
  if (!s || s === 'por confirmar') return null;

  // Soporta meses en español con acentos.
  const re = /^(\d{1,2})\s+de\s+([a-záéíóúñ]+)\s+(\d{4})$/i;
  const m = s.match(re);
  if (!m) return null;

  const day = Number(m[1]);
  const monthName = m[2];
  const year = Number(m[3]);

  const MONTHS: Record<string, number> = {
    enero: 1,
    febrero: 2,
    marzo: 3,
    abril: 4,
    mayo: 5,
    junio: 6,
    julio: 7,
    agosto: 8,
    septiembre: 9,
    octubre: 10,
    noviembre: 11,
    diciembre: 12,
  };

  const month = MONTHS[monthName];
  if (!month) return null;

  // Usamos UTC para evitar problemas de zona horaria en el "día".
  return new Date(Date.UTC(year, month - 1, day));
}

export type PrematchesKanbanColumns = {
  recent: Match[];
  upcoming: Match[];
  undated: Match[];
};

export function buildPrematchesKanbanColumns(matches: Match[], now = new Date()): PrematchesKanbanColumns {
  const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  const recent: Match[] = [];
  const upcoming: Match[] = [];
  const undated: Match[] = [];

  for (const m of matches) {
    const dt = parseSpanishDate(m.date);
    if (!dt) {
      undated.push(m);
      continue;
    }

    // Considera "recent" si es hoy o antes; "upcoming" si es posterior.
    if (dt.getTime() <= todayUTC.getTime()) recent.push(m);
    else upcoming.push(m);
  }

  // recent: más reciente primero; upcoming: más cercano primero.
  recent.sort((a, b) => {
    const da = parseSpanishDate(a.date)?.getTime() ?? 0;
    const db = parseSpanishDate(b.date)?.getTime() ?? 0;
    return db - da;
  });
  upcoming.sort((a, b) => {
    const da = parseSpanishDate(a.date)?.getTime() ?? 0;
    const db = parseSpanishDate(b.date)?.getTime() ?? 0;
    return da - db;
  });

  // undated: conserva orden original (JSON ya está ordenado por fecha descendente).
  return { recent, upcoming, undated };
}

