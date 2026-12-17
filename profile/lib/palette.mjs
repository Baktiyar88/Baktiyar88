// GitHub colours: contribution graph levels and page colours, light and dark.

export const THEMES = Object.freeze({
  light: Object.freeze({
    mode: 'light',
    bg: '#ffffff',
    border: '#d1d9e0',
    text: '#1f2328',
    muted: '#59636e',
    levels: Object.freeze(['#eff2f5', '#aceebb', '#4ac26b', '#2da44e', '#116329']),
  }),
  dark: Object.freeze({
    mode: 'dark',
    bg: '#0d1117',
    border: '#3d444d',
    text: '#f0f6fc',
    muted: '#9198a1',
    levels: Object.freeze(['#151b23', '#033a16', '#196c2e', '#2ea043', '#56d364']),
  }),
});

/** The brightest, most visible level: the "accent" of the cards. */
export const accent = (theme) => theme.levels[4];

const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

/**
 * `n` shades: index 0 is the empty square, the rest run evenly from
 * level 1 to level 4 of the contribution graph.
 */
export function ramp(levels, n) {
  const stops = levels.slice(1).map(toRgb);
  const shades = [levels[0]];
  for (let i = 0; i < n - 1; i += 1) {
    const t = n === 2 ? 1 : i / (n - 2);
    const pos = t * (stops.length - 1);
    const lo = Math.floor(pos);
    const hi = Math.min(stops.length - 1, lo + 1);
    const f = pos - lo;
    shades.push(toHex(stops[lo].map((v, k) => v + (stops[hi][k] - v) * f)));
  }
  return shades;
}

// Colours GitHub uses for common languages (only for the small dot on project cards).
const LANGUAGE_COLORS = {
  TypeScript: '#3178c6', JavaScript: '#f1e05a', Python: '#3572a5', Go: '#00add8',
  Java: '#b07219', 'C#': '#178600', Markdown: '#083fa1', Shell: '#89e051',
  HTML: '#e34c26', CSS: '#663399', Rust: '#dea584', Kotlin: '#a97bff',
};

export function languageColor(name, theme) {
  return Object.hasOwn(LANGUAGE_COLORS, name) ? LANGUAGE_COLORS[name] : accent(theme);
}
