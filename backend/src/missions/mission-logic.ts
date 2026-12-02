export function normalizePassword(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleUpperCase('pt-BR')
    .replace(/\s+/g, '');
}

export const MISSION_IDS = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6'] as const;
