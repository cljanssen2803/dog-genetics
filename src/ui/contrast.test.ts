/**
 * CAN THE TEXT BE READ?
 *
 * The palette is chosen by eye, and by eye a pale grey on cream paper looks
 * fine — right up until you take the phone outside. The accepted measure is
 * a contrast ratio of at least 4.5 for ordinary text and 3 for large bold
 * text, and three of the colours in this app were below it: the faint grey
 * used for nearly every secondary line, and the cream-on-coral of the two
 * most-tapped controls in the game.
 *
 * This reads the real colour values out of index.css and does the sums, so
 * the palette cannot quietly drift back.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');

/** Pull a custom property's value out of the stylesheet's light-mode block. */
function token(name: string): string {
  // The dark-mode block redefines some of these; take the first (light) one.
  const match = css.match(new RegExp(`${name}\\s*:\\s*(#[0-9a-fA-F]{3,8})`));
  if (!match) throw new Error(`index.css has no ${name}`);
  return match[1];
}

function luminance(hex: string): number {
  const full = hex.length === 4 ? hex.replace(/#(.)(.)(.)/, '#$1$1$2$2$3$3') : hex;
  const channels = [1, 3, 5].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function ratio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** The pairings the interface actually puts together. */
const PAIRS: { label: string; fg: string; bg: string; need: number }[] = [
  // Text on the cream paper and on white cards.
  { label: 'body text on paper', fg: '--color-ink', bg: '--color-paper', need: 4.5 },
  { label: 'soft text on paper', fg: '--color-ink-soft', bg: '--color-paper', need: 4.5 },
  { label: 'faint text on paper', fg: '--color-ink-faint', bg: '--color-paper', need: 4.5 },
  { label: 'faint text on a card', fg: '--color-ink-faint', bg: '--color-card', need: 4.5 },
  { label: 'faint text on the second paper', fg: '--color-ink-faint', bg: '--color-paper-2', need: 4.5 },

  // Cream text on the coloured worlds and buttons.
  { label: 'paper on the Time button', fg: '--color-paper', bg: '--color-coral-deep', need: 4.5 },
  { label: 'paper on the brand colour', fg: '--color-paper', bg: '--color-forest', need: 4.5 },
  { label: 'paper on the deep brand colour', fg: '--color-paper', bg: '--color-forest-2', need: 4.5 },
  { label: 'paper on the indigo world', fg: '--color-paper', bg: '--color-indigo', need: 4.5 },

  // Ink on the bright worlds, which are too light to carry cream.
  { label: 'ink on gold', fg: '--color-ink', bg: '--color-gold', need: 4.5 },
  { label: 'ink on coral', fg: '--color-ink', bg: '--color-coral', need: 3 },

  // The accent used for warning text.
  { label: 'deep accent text on paper', fg: '--color-rust-deep', bg: '--color-paper', need: 4.5 },
  { label: 'danger text on paper', fg: '--color-berry', bg: '--color-paper', need: 3 },
];

describe('palette contrast', () => {
  for (const pair of PAIRS) {
    it(`${pair.label} reads at ${pair.need}:1 or better`, () => {
      const fg = token(pair.fg);
      const bg = token(pair.bg);
      const measured = ratio(fg, bg);
      expect(
        measured,
        `${pair.label}: ${fg} on ${bg} is ${measured.toFixed(2)}:1, needs ${pair.need}:1`,
      ).toBeGreaterThanOrEqual(pair.need);
    });
  }

  it('keeps the faint grey distinguishable from the soft one', () => {
    // Darkening the faint colour to make it readable must not collapse the
    // three-level hierarchy into two.
    const faint = luminance(token('--color-ink-faint'));
    const soft = luminance(token('--color-ink-soft'));
    const ink = luminance(token('--color-ink'));
    expect(faint).toBeGreaterThan(soft);
    expect(soft).toBeGreaterThan(ink);
  });

  it('has a deep coral that is genuinely darker than the plain one', () => {
    expect(luminance(token('--color-coral-deep'))).toBeLessThan(luminance(token('--color-coral')));
  });
});

/**
 * AND THE SAME SUMS FOR DARK MODE.
 *
 * The block above reads the FIRST definition of each token, which is always
 * the light one -- that was deliberate, and it meant the dark theme was never
 * checked at all. Measuring the real rendered page found 39 failing pieces of
 * text in dark against 1 in light, the worst being the carrier-gene line at
 * 1.89:1 where 4.5:1 is the floor. In a breeding game that is the single most
 * important line on a dog's card, and it was effectively invisible.
 *
 * So: the same arithmetic, against the dark values.
 */

/** Everything inside the `prefers-color-scheme: dark` block, braces balanced. */
function darkBlock(): string {
  const start = css.indexOf('@media (prefers-color-scheme: dark)');
  if (start < 0) throw new Error('index.css has no dark-mode block');
  let depth = 0;
  for (let i = css.indexOf('{', start); i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}' && --depth === 0) return css.slice(start, i);
  }
  throw new Error('the dark-mode block is never closed');
}

const DARK = darkBlock();

/**
 * A token's value as dark mode actually sees it: the dark override when there
 * is one, otherwise the light value carries through unchanged -- which is
 * exactly how the four chromatic text colours came to be unreadable.
 */
function darkToken(name: string): string {
  // Last one wins, the way the browser resolves it -- two definitions of the
  // same token inside the block would otherwise test the one that loses.
  const all = [...DARK.matchAll(new RegExp(`${name}\\s*:\\s*(#[0-9a-fA-F]{3,8})`, 'g'))];
  return all.length ? all[all.length - 1][1] : token(name);
}

const DARK_PAIRS: { label: string; fg: string; bg: string; need: number }[] = [
  { label: 'body text on a dark card', fg: '--text', bg: '--card', need: 4.5 },
  { label: 'soft text on a dark card', fg: '--text-soft', bg: '--card', need: 4.5 },
  { label: 'faint text on a dark card', fg: '--text-faint', bg: '--card', need: 4.5 },
  { label: 'faint text on the dark page', fg: '--text-faint', bg: '--bg', need: 4.5 },

  // The four hues that are used as text. These are the ones that were wrong.
  { label: 'carrier text on a dark card', fg: '--color-clay', bg: '--card', need: 4.5 },
  { label: 'positive text on a dark card', fg: '--color-moss', bg: '--card', need: 4.5 },
  { label: 'danger text on a dark card', fg: '--color-berry', bg: '--card', need: 4.5 },
  { label: 'title text on a dark card', fg: '--color-rust-deep', bg: '--card', need: 4.5 },
];

describe('palette contrast in dark mode', () => {
  for (const pair of DARK_PAIRS) {
    it(`${pair.label} reads at ${pair.need}:1 or better`, () => {
      const fg = darkToken(pair.fg);
      const bg = darkToken(pair.bg);
      const measured = ratio(fg, bg);
      expect(
        measured,
        `${pair.label}: ${fg} on ${bg} is ${measured.toFixed(2)}:1, needs ${pair.need}:1`,
      ).toBeGreaterThanOrEqual(pair.need);
    });
  }
});
