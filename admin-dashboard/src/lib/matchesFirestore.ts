import { Match } from '@/lib/types';

/** Firebase guarda `all_matches` como `{ matches: Match[] }` o como arreglo plano (legacy). */
export function matchesFromFirestoreField(
  allMatches: unknown
): Match[] {
  if (Array.isArray(allMatches)) return allMatches as Match[];
  if (
    allMatches &&
    typeof allMatches === 'object' &&
    'matches' in allMatches &&
    Array.isArray((allMatches as { matches: unknown }).matches)
  ) {
    return (allMatches as { matches: Match[] }).matches;
  }
  return [];
}

/**
 * Payload para `updateDoc` / `setDoc`.
 * Usamos `all_matches` como arreglo (compatible con clientes que leen la lista directo).
 * El JSON local puede seguir usando `{ "matches": [...] }`; al subir se aplana.
 */
export function matchesFieldForFirestore(matches: Match[]) {
  return { all_matches: matches };
}
