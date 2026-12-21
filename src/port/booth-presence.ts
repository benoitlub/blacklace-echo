export type BoothPresence = 'here' | 'around' | 'away' | 'unknown';

export const BOOTH_MESSAGES: Record<BoothPresence, string> = {
  here: 'Marie-Jeanne est là. Sonne pour lui parler.',
  around: 'Marie-Jeanne est au port, mais Sherlock ne la confirme pas à la guérite.',
  away: 'Marie-Jeanne n’est pas à la guérite pour le moment.',
  unknown: 'Sherlock ne confirme pas sa présence.',
};

function record(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null ? value as Record<string, unknown> : undefined;
}

export function boothPresence(payload: unknown): BoothPresence {
  const values = record(payload)?.residents;
  if (!Array.isArray(values)) return 'unknown';
  const matches = values.map(record).filter(value => value?.id === 'marie-jeanne');
  if (matches.length !== 1) return 'unknown';
  const resident = matches[0]!;
  if (typeof resident.place !== 'string' || !resident.place) return 'unknown';
  if (resident.place !== 'port') return 'away';
  return resident.scene === 'marie-jeanne-booth' && resident.occupation === 'welcome' && resident.available === true
    ? 'here' : 'around';
}
