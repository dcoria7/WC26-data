/**
 * Sube el campo `all_matches` al documento Firestore WCPreMatches/matches.
 * Formato en Firestore: { all_matches: [ ... ] } (array; compatible con Swift)
 *
 * Requisitos:
 *   - Variable de entorno GOOGLE_APPLICATION_CREDENTIALS apuntando al JSON de cuenta de servicio
 *   - Proyecto Firebase correcto (mismo que en la cuenta de servicio)
 *
 * Uso:
 *   npm run upload-prematches
 *   npm run upload-prematches -- --dry-run
 */

import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const jsonPath = join(__dirname, '..', '..', 'firebase_preworldcup_matches_json.json');
const dryRun = process.argv.includes('--dry-run');

const raw = JSON.parse(readFileSync(jsonPath, 'utf8'));
const am = raw.all_matches;
let matches;
if (Array.isArray(am)) {
  matches = am;
} else if (am && typeof am === 'object' && Array.isArray(am.matches)) {
  matches = am.matches;
} else {
  console.error(
    'Error: all_matches debe ser un arreglo o { "matches": [ ... ] }.'
  );
  process.exit(1);
}

if (dryRun) {
  console.log(`[dry-run] JSON válido: ${matches.length} partidos. Sin escritura en Firestore.`);
  process.exit(0);
}

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.error(
    'Define GOOGLE_APPLICATION_CREDENTIALS con la ruta al JSON de la cuenta de servicio, o usa --dry-run.'
  );
  process.exit(1);
}

const { default: admin } = await import('firebase-admin');
admin.initializeApp();
const db = admin.firestore();
// Firestore: all_matches como arreglo (la mayoría de apps leen así; el JSON puede estar anidado)
await db.doc('WCPreMatches/matches').set({ all_matches: matches }, { merge: true });
console.log(`Listo: WCPreMatches/matches actualizado con ${matches.length} partidos.`);
