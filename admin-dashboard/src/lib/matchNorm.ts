export function normTeamName(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function pairKey(teamA: string, teamB: string): string {
  const a = normTeamName(teamA);
  const b = normTeamName(teamB);
  return [a, b].sort().join(' vs ');
}

// Aliases comunes EN -> ES (normalizados). Se usa solo para comparación/dedupe y para aplicar al JSON.
const EN_TO_ES: Record<string, string> = {
  // frecuentes (World Cup / amistosos)
  france: 'Francia',
  brazil: 'Brasil',
  croatia: 'Croacia',
  qatar: 'Catar',
  cape_verde: 'Cabo Verde',
  netherlands: 'Países Bajos',
  england: 'Inglaterra',
  scotland: 'Escocia',
  switzerland: 'Suiza',
  belgium: 'Bélgica',
  tunisia: 'Túnez',
  morocco: 'Marruecos',
  paraguay: 'Paraguay',
  japan: 'Japón',
  jordan: 'Jordania',
  austria: 'Austria',
  algeria: 'Argelia',
  senegal: 'Senegal',
  norway: 'Noruega',
  colombia: 'Colombia',
  egypt: 'Egipto',
  panama: 'Panamá',

  // otros que suelen salir en ESPN (amistosos)
  moldova: 'Moldavia',
  hungary: 'Hungría',
  kazakhstan: 'Kazajistán',
  united_arab_emirates: 'Emiratos Árabes Unidos',
  dominican_republic: 'República Dominicana',
  el_salvador: 'El Salvador',
  cyprus: 'Chipre',
  belarus: 'Bielorrusia',
};

export function canonicalizeTeamName(raw: string): string {
  const n = normTeamName(raw).replace(/\s+/g, '_');
  return EN_TO_ES[n] ?? raw;
}

