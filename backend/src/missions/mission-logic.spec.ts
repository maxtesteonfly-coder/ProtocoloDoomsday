import { normalizePassword } from './mission-logic';

describe('normalizePassword', () => {
  it('ignores case, accents, and internal or surrounding whitespace', () => {
    expect(normalizePassword('  João  da  Silva ')).toBe('JOAODASILVA');
  });

  it('preserves numbers and punctuation that are part of codes', () => {
    expect(normalizePassword('  210 ')).toBe('210');
    expect(normalizePassword('doom-day')).toBe('DOOM-DAY');
  });
});
