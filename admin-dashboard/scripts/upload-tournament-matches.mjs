/**
 * Sube all_matches al documento WCtournament/matches como ARREGLO (compatible con Swift y demás clientes).
 * Lee firebase_matches_json.json (all_matches array o { matches: [...] }).
 */

import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const jsonPath = join(__dirname, '..', '..', 'firebase_matches_json.json');
const dryRun = process.argv.includes('--dry-run');

const raw = JSON.parse(readFileSync(jsonPath, 'utf8'));
const am = raw.all_matches;
let matches;
if (Array.isArray(am)) {
  matches = am;
} else if (am && typeof am === 'object' && Array.isArray(am.matches)) {
  matches = am.matches;
} else {
  console.error('Error: all_matches debe ser arreglo o { matches: [...] }.');
  process.exit(1);
}

if (dryRun) {
  console.log(`[dry-run] Torneo: ${matches.length} partidos.`);
  process.exit(0);
}

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.error('Define GOOGLE_APPLICATION_CREDENTIALS o usa --dry-run.');
  process.exit(1);
}

const { default: admin } = await import('firebase-admin');
admin.initializeApp();
const db = admin.firestore();
await db.doc('WCtournament/matches').set({ all_matches: matches }, { merge: true });
console.log(`Listo: WCtournament/matches → ${matches.length} partidos (all_matches como array).`);
