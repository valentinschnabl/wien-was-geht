import { DESCRIPTION_TEASER_MAX, toTeaser } from './text.util';

describe('toTeaser', () => {
  it('keeps short descriptions and normalises whitespace', () => {
    expect(toTeaser('  Jazz   Session\n mit  Jam ')).toBe('Jazz Session mit Jam');
    expect(toTeaser('')).toBeNull();
    expect(toTeaser(null)).toBeNull();
  });

  it('cuts long descriptions at a sentence end within the limit', () => {
    const text = `${'Erster Satz über das Konzert mit vielen Details. '.repeat(4)}${'Weiter geht es. '.repeat(30)}`;
    const teaser = toTeaser(text)!;
    expect(teaser.length).toBeLessThanOrEqual(DESCRIPTION_TEASER_MAX);
    expect(teaser.endsWith('.')).toBe(true);
  });

  it('cuts at a word boundary with an ellipsis when there is no sentence end', () => {
    const teaser = toTeaser('wort '.repeat(200))!;
    expect(teaser.length).toBeLessThanOrEqual(DESCRIPTION_TEASER_MAX + 1);
    expect(teaser.endsWith('wort…')).toBe(true);
  });
});
