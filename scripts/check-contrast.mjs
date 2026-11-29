const hex = (h) => {
  const s = h.replace('#', '');
  const n =
    s.length === 3
      ? s
          .split('')
          .map((c) => c + c)
          .join('')
      : s;
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255);
};
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = (h) => {
  const [r, g, b] = hex(h).map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const themes = {
  light: {
    bg: '#f6f7f9',
    surface: '#ffffff',
    'surface-sunk': '#eef1f4',
    border: '#dde3e9',
    text: '#14181d',
    'text-muted': '#5b6673',
    accent: '#1a3c5e',
    'accent-soft': '#e8eef4',
    good: '#2c7049',
    'good-soft': '#e2f0e8',
    'on-good': '#ffffff',
    info: '#2b5f94',
    'info-soft': '#e4edf6',
    warn: '#8a6118',
    'warn-soft': '#fbf0db',
    danger: '#a3302a',
    'danger-soft': '#f8e6e5',
  },
  dark: {
    bg: '#11151a',
    surface: '#181d24',
    'surface-sunk': '#212831',
    border: '#2f3842',
    text: '#e7edf3',
    'text-muted': '#9fabb8',
    accent: '#86b9ec',
    'accent-soft': '#1b2a3a',
    good: '#62cf8d',
    'good-soft': '#143022',
    'on-good': '#0e2416',
    info: '#7fbaf0',
    'info-soft': '#152637',
    warn: '#e4b55c',
    'warn-soft': '#342817',
    danger: '#f28c84',
    'danger-soft': '#3a1c19',
  },
};

// fg, bg, where it appears, and the floor it must clear
const pairs = [
  ['text', 'bg', 'body text on the page', 4.5],
  ['text', 'surface', 'body text on a card', 4.5],
  ['text-muted', 'bg', 'muted text on the page', 4.5],
  ['text-muted', 'surface', 'muted text on a card', 4.5],
  ['text-muted', 'surface-sunk', 'unscored badge, withdrawn chip', 4.5],
  ['accent', 'surface', 'links, filled button label', 4.5],
  ['accent', 'bg', 'links on the page', 4.5],
  ['good', 'good-soft', 'strong score band, interview chip', 4.5],
  ['info', 'info-soft', 'fair score band, applied chip', 4.5],
  ['warn', 'warn-soft', 'weak score band, section warning', 4.5],
  ['danger', 'danger-soft', 'rejected chip, inline errors', 4.5],
  ['good', 'surface', 'fresh freshness pill', 4.5],
  ['warn', 'surface', 'not-counted note on a role card', 4.5],
  ['danger', 'surface', 'dialog error text', 4.5],
  ['border', 'surface', 'card and chip outlines', 1.5],
  ['border', 'bg', 'sticky header rule', 1.5],
];

for (const [name, t] of Object.entries(themes)) {
  console.log(`\n=== ${name} ===`);
  let failed = 0;
  for (const [fg, bg, where, floor] of pairs) {
    const r = ratio(t[fg], t[bg]);
    const ok = r >= floor;
    if (!ok) failed++;
    console.log(
      `${ok ? 'PASS' : 'FAIL'}  ${r.toFixed(2).padStart(5)} (min ${floor})  --${fg} on --${bg}  ${where}`,
    );
  }
  // white on a filled --good chip
  const offer = ratio(t['on-good'], t.good);
  console.log(
    `${offer >= 4.5 ? 'PASS' : 'FAIL'}  ${offer.toFixed(2).padStart(5)} (min 4.5)  --on-good on --good  offer chip`,
  );
  if (offer < 4.5) failed++;
  console.log(failed === 0 ? 'all clear' : `${failed} failing`);
}
