import { NextResponse } from 'next/server';
import { readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

function getRepoRoot() {
  // route.ts en: admin-dashboard/src/app/api/sync-local-from-firestore/route.ts
  return join(__dirname, '../../../../../');
}

function requireTokenIfProd(req: Request): boolean {
  const nodeEnv = process.env.NODE_ENV;
  const expected = process.env.ADMIN_IMPORT_TOKEN;
  if (nodeEnv !== 'production') return true;
  if (!expected) return false;
  const provided = req.headers.get('x-admin-run-token');
  return provided === expected;
}

type ServiceAccountJson = {
  project_id?: string;
  client_email?: string;
  private_key?: string;
};

function loadServiceAccount(repoRoot: string): ServiceAccountJson | null {
  // Preferir GOOGLE_APPLICATION_CREDENTIALS si existe.
  const envPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  const candidatePaths = [
    envPath,
    // fallback repo root: el archivo que ya usas en scripts python
    join(repoRoot, 'copa-mundial-2026-44fff-firebase.json'),
  ].filter((p): p is string => Boolean(p));

  for (const p of candidatePaths) {
    try {
      const parsed = JSON.parse(readFileSync(p, 'utf8')) as ServiceAccountJson;
      if (parsed?.project_id && parsed?.client_email && parsed?.private_key) return parsed;
    } catch {
      // ignore and try next
    }
  }
  return null;
}

async function getFirestore(repoRoot: string) {
  const { default: admin } = await import('firebase-admin');
  if (admin.apps.length === 0) {
    const sa = loadServiceAccount(repoRoot);
    if (sa) {
      admin.initializeApp({
        credential: admin.credential.cert(sa as admin.ServiceAccount),
        projectId: sa.project_id,
      });
    } else {
      // Fallback a ADC; puede fallar si no hay projectId (mostramos error más útil).
      admin.initializeApp();
    }
  }
  return admin.firestore();
}

function saveJson(repoRoot: string, filename: string, data: unknown) {
  const path = join(repoRoot, filename);
  writeFileSync(path, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

export async function POST(req: Request) {
  if (!requireTokenIfProd(req)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 403 });
  }

  const body = (await req.json().catch(() => ({}))) as { target?: 'prematches' | 'matches' | 'groups' | 'all' };
  const target = body.target ?? 'prematches';

  try {
    const repoRoot = getRepoRoot();
    const db = await getFirestore(repoRoot);

    const written: Array<{ target: string; file: string; count?: number }> = [];

    async function syncPrematches() {
      const snap = await db.doc('WCPreMatches/matches').get();
      const data = snap.data() as { all_matches?: unknown } | undefined;
      const allMatches = data?.all_matches;
      const matches = Array.isArray(allMatches)
        ? allMatches
        : allMatches && typeof allMatches === 'object' && Array.isArray((allMatches as { matches?: unknown }).matches)
          ? (allMatches as { matches: unknown[] }).matches
          : [];

      saveJson(repoRoot, 'firebase_preworldcup_matches_json.json', { all_matches: { matches } });
      written.push({ target: 'prematches', file: 'firebase_preworldcup_matches_json.json', count: matches.length });
    }

    async function syncMatches() {
      const snap = await db.doc('WCtournament/matches').get();
      const data = snap.data() as { all_matches?: unknown } | undefined;
      const allMatches = data?.all_matches;
      const matches = Array.isArray(allMatches)
        ? allMatches
        : allMatches && typeof allMatches === 'object' && Array.isArray((allMatches as { matches?: unknown }).matches)
          ? (allMatches as { matches: unknown[] }).matches
          : [];

      saveJson(repoRoot, 'firebase_matches_json.json', { all_matches: { matches } });
      written.push({ target: 'matches', file: 'firebase_matches_json.json', count: matches.length });
    }

    async function syncGroups() {
      const snap = await db.doc('WCgroups/all_groups').get();
      const groups = (snap.data() ?? {}) as Record<string, unknown>;
      saveJson(repoRoot, 'firebase_groups_json.json', { all_groups: groups });
      written.push({ target: 'groups', file: 'firebase_groups_json.json', count: Object.keys(groups).length });
    }

    if (target === 'prematches') await syncPrematches();
    else if (target === 'matches') await syncMatches();
    else if (target === 'groups') await syncGroups();
    else {
      await syncPrematches();
      await syncMatches();
      await syncGroups();
    }

    return NextResponse.json({ ok: true, written });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    const hint =
      msg.includes('Unable to detect a Project Id')
        ? 'No se pudo detectar projectId. Configura GOOGLE_APPLICATION_CREDENTIALS o asegúrate de tener el archivo `copa-mundial-2026-44fff-firebase.json` en la raíz.'
        : undefined;
    return NextResponse.json({ ok: false, error: msg, hint }, { status: 500 });
  }
}

