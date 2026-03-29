import { NextResponse } from 'next/server';
import { readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import type { Match } from '@/lib/types';
import { parseSpanishDate } from '@/lib/prematchesLocal';
import { canonicalizeTeamName, normTeamName, pairKey } from '@/lib/matchNorm';

const __dirname = dirname(fileURLToPath(import.meta.url));

function getRepoRoot() {
  return join(__dirname, '../../../../../');
}

function ymdToEspnDateParam(ymd: string): string | null {
  // Espera YYYY-MM-DD
  const m = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return `${m[1]}${m[2]}${m[3]}`;
}

function ymdToSpanishDate(ymd: string): string | null {
  const m = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const MONTHS = [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ];
  const monthName = MONTHS[mo - 1];
  if (!monthName) return null;
  return `${d} de ${monthName} ${y}`;
}

function loadLocalPrematches(): Match[] {
  const repoRoot = getRepoRoot();
  const jsonPath = join(repoRoot, 'firebase_preworldcup_matches_json.json');
  const parsed = JSON.parse(readFileSync(jsonPath, 'utf8')) as { all_matches?: unknown };
  const am = parsed.all_matches;
  if (Array.isArray(am)) return am as Match[];
  if (am && typeof am === 'object') {
    const maybe = am as { matches?: unknown };
    if (Array.isArray(maybe.matches)) return maybe.matches as Match[];
  }
  return [];
}

function loadQualifiedTeams(): Set<string> {
  const repoRoot = getRepoRoot();
  const groupsPath = join(repoRoot, 'firebase_groups_json.json');
  const parsed = JSON.parse(readFileSync(groupsPath, 'utf8')) as { all_groups?: unknown };
  const all = parsed.all_groups;
  const out = new Set<string>();
  if (!all || typeof all !== 'object') return out;

  const groups = all as Record<string, unknown>;
  for (const g of Object.values(groups)) {
    if (!g || typeof g !== 'object') continue;
    const teams = (g as { teams?: unknown }).teams;
    if (!Array.isArray(teams)) continue;
    for (const t of teams) {
      if (!t || typeof t !== 'object') continue;
      const name = (t as { name?: unknown }).name;
      if (typeof name === 'string' && name.trim() && !name.toLowerCase().includes('ganador') && name.toLowerCase() !== 'tbd') {
        out.add(normTeamName(name));
      }
    }
  }
  return out;
}

function saveLocalPrematches(matches: Match[]) {
  const repoRoot = getRepoRoot();
  const jsonPath = join(repoRoot, 'firebase_preworldcup_matches_json.json');
  const out = { all_matches: { matches } };
  writeFileSync(jsonPath, JSON.stringify(out, null, 2) + '\n', 'utf8');
}

function assignNextId(matches: Match[]): string {
  // simpler: compute max then increment, but keep stable if called repeatedly
  let max = 0;
  for (const m of matches) {
    const id = m.id ?? '';
    const mm = /^match_(\d+)$/.exec(id);
    if (!mm) continue;
    const n = Number(mm[1]);
    if (Number.isFinite(n)) max = Math.max(max, n);
  }
  return `match_${String(max + 1).padStart(3, '0')}`;
}

type EspnFound = { homeTeam: string; awayTeam: string; gameId: string; league: 'fifa.friendly' | 'nonfifa' };

function ymdToEspnHeading(ymd: string): string | null {
  const m = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  const fmt = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
  // "Sunday, June 7, 2026"
  return fmt.format(dt);
}

function sliceHtmlToExactDaySection(html: string, ymd: string): string {
  const heading = ymdToEspnHeading(ymd);
  if (!heading) return '';

  const idx = html.indexOf(heading);
  if (idx < 0) {
    // si no encontramos encabezado exacto, evitamos contar basura
    return '';
  }

  const rest = html.slice(idx);
  // siguiente encabezado tipo "Tuesday, June 9, 2026"
  const nextRe = /(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),\s+[A-Z][a-z]+\s+\d{1,2},\s+\d{4}/g;
  nextRe.lastIndex = heading.length;
  const m = nextRe.exec(rest);
  const end = m ? m.index : rest.length;
  return rest.slice(0, end);
}

function buildKnownTeams(local: Match[]): { byNorm: Map<string, string> } {
  const byNorm = new Map<string, string>();
  for (const m of local) {
    if (m.homeTeam) byNorm.set(normTeamName(m.homeTeam), m.homeTeam);
    if (m.awayTeam) byNorm.set(normTeamName(m.awayTeam), m.awayTeam);
  }
  return { byNorm };
}

function bestSplitTeamsFromSlug(parts: string[], known: { byNorm: Map<string, string> }): { home: string; away: string } | null {
  if (parts.length < 2) return null;

  // Probar todos los puntos de corte y preferir el que matchee 2 equipos conocidos.
  let best: { score: number; home: string; away: string } | null = null;
  for (let i = 1; i < parts.length; i++) {
    const left = titleize(parts.slice(0, i).join(' '));
    const right = titleize(parts.slice(i).join(' '));
    const leftCanon = canonicalizeTeamName(left);
    const rightCanon = canonicalizeTeamName(right);
    const leftKnown = known.byNorm.get(normTeamName(leftCanon));
    const rightKnown = known.byNorm.get(normTeamName(rightCanon));
    const score = (leftKnown ? 1 : 0) + (rightKnown ? 1 : 0);
    const home = leftKnown ?? leftCanon;
    const away = rightKnown ?? rightCanon;

    if (!best || score > best.score) best = { score, home, away };
    if (best.score === 2) break; // óptimo
  }

  return best ? { home: best.home, away: best.away } : null;
}

function extractEspnMatchesFromHtml(html: string, league: EspnFound['league'], knownTeams: { byNorm: Map<string, string> }): EspnFound[] {
  // Busca links de partido con gameId y el slug contiene "teamA-teamB"
  // Ej: /soccer/match/_/gameId/401866138/moldova-armenia
  const out: EspnFound[] = [];
  const re = /\/soccer\/match\/_\/gameId\/(\d+)\/([a-z0-9-]+)"/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const gameId = m[1];
    const slug = m[2];
    const parts = slug.split('-').filter(Boolean);
    if (parts.length < 2) continue;
    const split = bestSplitTeamsFromSlug(parts, knownTeams);
    if (!split) continue;
    out.push({ homeTeam: split.home, awayTeam: split.away, gameId, league });
  }
  // Dedup por gameId
  const seen = new Set<string>();
  return out.filter((x) => {
    if (seen.has(x.gameId)) return false;
    seen.add(x.gameId);
    return true;
  });
}

function titleize(s: string): string {
  return s
    .split(' ')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ')
    .replace(/\bUs\b/g, 'US');
}

function buildIconMap(matches: Match[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const m of matches) {
    if (m.homeTeam && m.homeIcon) map[m.homeTeam] = m.homeIcon;
    if (m.awayTeam && m.awayIcon) map[m.awayTeam] = m.awayIcon;
  }
  return map;
}

function sortBySpanishDateDesc(matches: Match[]): Match[] {
  return [...matches].sort((a, b) => {
    const da = parseSpanishDate(a.date)?.getTime() ?? 0;
    const db = parseSpanishDate(b.date)?.getTime() ?? 0;
    return db - da;
  });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { date?: string; apply?: boolean };
  const ymd = body.date;
  if (!ymd || typeof ymd !== 'string') {
    return NextResponse.json({ ok: false, error: 'Missing date (YYYY-MM-DD)' }, { status: 400 });
  }

  const dateParam = ymdToEspnDateParam(ymd);
  const dateEs = ymdToSpanishDate(ymd);
  if (!dateParam || !dateEs) {
    return NextResponse.json({ ok: false, error: 'Invalid date format (YYYY-MM-DD)' }, { status: 400 });
  }

  // 1) Fetch ESPN schedule (FIFA Friendly)
  const urls = [
    { league: 'fifa.friendly' as const, url: `https://www.espn.com/soccer/schedule/_/date/${dateParam}/league/fifa.friendly` },
    { league: 'nonfifa' as const, url: `https://www.espn.com/soccer/schedule/_/date/${dateParam}/league/nonfifa` },
  ];

  const local = loadLocalPrematches();
  const knownTeams = buildKnownTeams(local);
  const qualified = loadQualifiedTeams();

  const found: EspnFound[] = [];
  for (const u of urls) {
    const res = await fetch(u.url, { headers: { 'user-agent': 'Mozilla/5.0' } });
    if (!res.ok) continue;
    const html = await res.text();
    const dayHtml = sliceHtmlToExactDaySection(html, ymd);
    if (!dayHtml) continue;
    found.push(
      ...extractEspnMatchesFromHtml(dayHtml, u.league === 'fifa.friendly' ? 'fifa.friendly' : 'nonfifa', knownTeams),
    );
  }

  // Filtra a solo partidos donde participe al menos 1 equipo clasificado (según groups JSON local).
  const foundRelevant = found.filter((m) => {
    const h = normTeamName(canonicalizeTeamName(m.homeTeam));
    const a = normTeamName(canonicalizeTeamName(m.awayTeam));
    return qualified.has(h) || qualified.has(a);
  });

  // 2) Compare vs local JSON for that Spanish date
  const localSameDay = local.filter((m) => m.date === dateEs);
  const localKeys = new Set(
    localSameDay.map((m) => pairKey(canonicalizeTeamName(m.homeTeam), canonicalizeTeamName(m.awayTeam))),
  );

  const missing = foundRelevant.filter(
    (f) => !localKeys.has(pairKey(canonicalizeTeamName(f.homeTeam), canonicalizeTeamName(f.awayTeam))),
  );

  // 3) Optionally apply to JSON
  let applied: Match[] = [];
  if (body.apply) {
    const iconMap = buildIconMap(local);
    const toAdd: Match[] = [];
    for (const m of missing) {
      const homeTeam = canonicalizeTeamName(m.homeTeam);
      const awayTeam = canonicalizeTeamName(m.awayTeam);
      toAdd.push({
        id: assignNextId(local),
        homeTeam,
        homeIcon: iconMap[homeTeam] ?? 'tbd',
        awayTeam,
        awayIcon: iconMap[awayTeam] ?? 'tbd',
        homeScore: null,
        awayScore: null,
        status: 'scheduled',
        date: dateEs,
        time: 'Por confirmar',
        venue: 'Por confirmar',
        phase: 'friendly',
        groupId: 'amistoso',
        matchday: null,
        qualifier: 'Amistoso internacional',
      });
      // push immediately to keep ID increments
      local.push(toAdd[toAdd.length - 1]);
    }
    const sorted = sortBySpanishDateDesc(local);
    saveLocalPrematches(sorted);
    applied = toAdd;
  }

  return NextResponse.json({
    ok: true,
    date: ymd,
    dateEs,
    foundCount: foundRelevant.length,
    missingCount: missing.length,
    found: foundRelevant,
    missing,
    applied,
  });
}

