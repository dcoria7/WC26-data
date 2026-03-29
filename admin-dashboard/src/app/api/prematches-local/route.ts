import { NextResponse } from 'next/server';
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import type { Match } from '@/lib/types';
import { buildPrematchesKanbanColumns } from '@/lib/prematchesLocal';

const __dirname = dirname(fileURLToPath(import.meta.url));

function loadLocalPrematches(): Match[] {
  // route.ts ubicado en: admin-dashboard/src/app/api/prematches-local/route.ts
  // => repoRoot: ../../../../../
  const repoRoot = join(__dirname, '../../../../../');
  const jsonPath = join(repoRoot, 'firebase_preworldcup_matches_json.json');

  type LocalJson = { all_matches?: unknown };
  const parsed = JSON.parse(readFileSync(jsonPath, 'utf8')) as LocalJson;
  const am = parsed.all_matches;

  if (Array.isArray(am)) return am as Match[];
  if (am && typeof am === 'object') {
    const maybe = am as { matches?: unknown };
    if (Array.isArray(maybe.matches)) return maybe.matches as Match[];
  }
  return [];
}

export async function GET() {
  const matches = loadLocalPrematches();
  const columns = buildPrematchesKanbanColumns(matches, new Date());

  return NextResponse.json({
    ok: true,
    counts: {
      recent: columns.recent.length,
      upcoming: columns.upcoming.length,
      undated: columns.undated.length,
    },
    columns,
  });
}

