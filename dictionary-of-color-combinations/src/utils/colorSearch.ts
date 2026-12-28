import {
  WADA_COLORS,
  WADA_COMBINATIONS,
  type WadaColor,
  type WadaCombination,
} from '../data/sanzoWada';

export interface ColorMatch {
  color: WadaColor;
  deltaE: number;
  similarityPct: number;
  matchType: 'exact' | 'name' | 'similar' | 'hex';
}

export interface ResolvedWordColor {
  hex: string;
  label: string;
  description?: string;
  source: 'local' | 'ai' | 'hex';
  correctedFrom?: string;
}

export interface SearchResult {
  query: string;
  targetHex: string | null;
  targetLabel: string | null;
  targetDescription: string | null;
  targetSource: 'local' | 'ai' | 'hex' | 'plate' | null;
  correctedFrom: string | null;
  directComboId: number | null;
  matches: ColorMatch[];
  combinations: WadaCombination[];
  isEmptyQuery: boolean;
  isUnrecognized: boolean;
  needsInterpretation: boolean;
  hasCompoundOrUnknownWords: boolean;
}

export type CombinationSizeFilter = 'all' | 2 | 3 | 4;
export type CombinationSort = 'id-asc' | 'id-desc' | 'count-desc' | 'hue';

// Expanded natural-language color lexicon (CSS, XKCD, artist pigments, botanicals, minerals, foods, materials)
const COLOR_KEYWORDS: Record<string, string> = {
  // Reds & pinks
  red: '#d62828',
  crimson: '#b51f33',
  scarlet: '#e62e22',
  vermilion: '#e34234',
  vermillion: '#e34234',
  cinnabar: '#e34234',
  carnelian: '#b31b1b',
  ruby: '#9b111e',
  cherry: '#c41e3a',
  carmine: '#960018',
  garnet: '#73222a',
  burgundy: '#6e1e2b',
  bordeaux: '#5c1726',
  claret: '#7f1734',
  oxblood: '#4a1216',
  maroon: '#631f24',
  wine: '#722f37',
  sangria: '#92000a',
  merlot: '#732433',
  cardinal: '#c41e3a',
  fire: '#e23d28',
  firetruck: '#ce2029',
  blood: '#8a0303',
  brick: '#a63a2b',
  rust: '#b7410e',
  paprika: '#c84b26',
  terracotta: '#c96446',
  clay: '#c96f4e',
  sienna: '#a0522d',
  coral: '#ff6f59',
  salmon: '#fa8072',
  peach: '#f4b183',
  nectarine: '#f28b50',
  apricot: '#fb9c5c',
  melons: '#f7a582',
  melon: '#f7a582',
  cantaloupe: '#f5a162',
  flamingo: '#fc8eac',
  pink: '#f283a8',
  rose: '#d95c78',
  rosewood: '#652d36',
  blush: '#f2b8c6',
  bubblegum: '#ff69b4',
  hotpink: '#ff1f8f',
  peony: '#e66c8e',
  hibiscus: '#c72c5e',
  strawberry: '#e63956',
  watermelon: '#fc5b6e',
  raspberry: '#c71f5e',
  cranberry: '#9e1b32',
  magenta: '#e600b8',
  fuchsia: '#ff00b3',
  fuschia: '#ff00b3',
  cerise: '#de3163',
  puce: '#cc8899',
  mauve: '#9f7c95',
  berry: '#8f2454',
  mulberry: '#701f4e',
  plum: '#6b2d5c',
  fig: '#5a3246',
  raisin: '#3d2633',
  eggplant: '#4b2342',
  aubergine: '#47213d',

  // Oranges, yellows & golds
  orange: '#f26a1b',
  tangerine: '#f28500',
  clementine: '#ee7600',
  persimmon: '#ec5800',
  pumpkin: '#e86f1c',
  carrot: '#ed7d1f',
  mandarin: '#f37a22',
  papaya: '#f59f5c',
  mango: '#f7b529',
  amber: '#e09f1f',
  marigold: '#eaa221',
  saffron: '#f4c430',
  turmeric: '#e3a615',
  honey: '#d9981f',
  butterscotch: '#e09540',
  caramel: '#b87333',
  ginger: '#b06528',
  cinnamon: '#aa6c42',
  copper: '#b86333',
  bronze: '#8f6234',
  brass: '#b5a642',
  ochre: '#cc942b',
  ocher: '#cc942b',
  mustard: '#d4a62a',
  curry: '#c99c26',
  gold: '#d4af37',
  goldenrod: '#daa520',
  yellow: '#f2d61f',
  lemon: '#fff033',
  canary: '#ffef33',
  dandelion: '#f0e130',
  butter: '#f5e68b',
  buttercup: '#f9e04b',
  sunflower: '#f4c824',
  banana: '#fae24c',
  pineapple: '#f2d34c',
  corn: '#f0d85c',
  straw: '#e4d96f',
  wheat: '#e6d3a3',
  flax: '#eedc82',
  champagne: '#ead8b8',
  cream: '#f5ebd1',
  vanilla: '#f3e5ab',
  ivory: '#f4efe0',
  ecru: '#e0d3b6',
  parchment: '#e6dbc2',
  linen: '#e9e1d2',
  oatmeal: '#dfd3be',
  biscuit: '#dec7a4',
  buff: '#dfc195',
  sand: '#d6be96',
  sandstone: '#c9b08a',
  beige: '#dccbb2',
  tan: '#c29b70',
  camel: '#b9935a',
  khaki: '#b2a06b',

  // Lime, yellow-green & greens
  citron: '#c8d624',
  volt: '#ceff00',
  acid: '#b0ff14',
  chartreuse: '#b8e600',
  lime: '#7ed914',
  pear: '#c4d82e',
  kiwi: '#8ee53f',
  greenyellow: '#c4e823',
  yellowgreen: '#a4d628',
  pistachio: '#93c572',
  avocado: '#6b8e23',
  matcha: '#7f9e52',
  absinthe: '#9fb846',
  apple: '#8db600',
  grass: '#4ca626',
  leaf: '#5a9436',
  meadow: '#5b9a3d',
  clover: '#388e3c',
  kelly: '#31a341',
  green: '#2f8f46',
  fern: '#4f7942',
  moss: '#63783b',
  lichen: '#8b956d',
  olive: '#73762f',
  army: '#4b5320',
  drab: '#6b6446',
  sage: '#8c9c7e',
  eucalyptus: '#6f8f7b',
  mint: '#98e0ba',
  spearmint: '#64d1a0',
  seafoam: '#8cc7b5',
  celadon: '#a3c4a6',
  jade: '#2fa87d',
  malachite: '#169665',
  emerald: '#1e9e5c',
  viridian: '#277a66',
  pine: '#24523b',
  forest: '#225432',
  spruce: '#2c594f',
  cypress: '#2e4e44',
  hunter: '#2c4f3b',
  juniper: '#466153',

  // Teals, cyans & blues
  teal: '#187c82',
  peacock: '#0c6d7a',
  petrol: '#125b66',
  lagoon: '#1e8c99',
  mallard: '#205c63',
  verdigris: '#43b3ae',
  turquoise: '#30cfd0',
  aqua: '#00d9e0',
  aquamarine: '#6ee7d4',
  cyan: '#00bcd4',
  robin: '#00cccc',
  cerulean: '#2587be',
  sky: '#6eb8eb',
  ice: '#b5e3f5',
  glacier: '#95c9de',
  azure: '#1b7be0',
  cornflower: '#5d8de6',
  periwinkle: '#8696e0',
  babyblue: '#89cff0',
  powderblue: '#a9cce3',
  steel: '#4e7391',
  denim: '#3f628a',
  chambray: '#7896b8',
  blue: '#1f5ec4',
  cobalt: '#1447b0',
  ultramarine: '#1e35b8',
  royal: '#2447c4',
  sapphire: '#163b8a',
  lapis: '#22429c',
  ocean: '#125a8f',
  marine: '#0d3b66',
  nautical: '#163a5f',
  navy: '#182854',
  prussian: '#133152',
  midnight: '#161f47',
  twilight: '#3c456e',
  dusk: '#52567d',
  storm: '#4b5a69',
  indigo: '#2e2b7a',

  // Purples & violets
  violet: '#7030c4',
  purple: '#7c28ad',
  amethyst: '#8e52b8',
  orchid: '#c464bd',
  heliotrope: '#c870ff',
  iris: '#5a4fcf',
  lavender: '#a991d4',
  lilac: '#c299cf',
  wisteria: '#a186c4',
  thistle: '#cbb2cf',
  grape: '#5f2580',

  // Browns & earths
  brown: '#6e4526',
  chestnut: '#7d3a24',
  mahogany: '#5c231c',
  walnut: '#593e2e',
  espresso: '#3d281e',
  coffee: '#5c4130',
  cocoa: '#63412c',
  chocolate: '#4e2e1e',
  umber: '#573c2a',
  sepia: '#664a2e',
  suede: '#8c6b4d',
  leather: '#7c4d2e',
  cognac: '#9e5227',
  bourbon: '#944a1f',
  whiskey: '#a66229',
  hazelnut: '#8f6948',
  driftwood: '#947f69',
  taupe: '#85786c',
  mushroom: '#9c8c7e',
  greige: '#a3998b',
  fawn: '#b89474',

  // Neutrals & monochrome
  white: '#f7f6f2',
  snow: '#f8f8f5',
  alabaster: '#f0eee6',
  pearl: '#e8e5dc',
  milk: '#f2f0e8',
  bone: '#e3ded0',
  chalk: '#ebe8e0',
  silver: '#bfc0bc',
  ash: '#9c9b94',
  fog: '#b2b4b0',
  mist: '#c2c7c7',
  cloud: '#d0d0cb',
  stone: '#9c998f',
  gray: '#80807c',
  grey: '#80807c',
  pewter: '#7a7d7d',
  slate: '#53606e',
  graphite: '#474744',
  gunmetal: '#3b4248',
  charcoal: '#333330',
  smoke: '#6c6c68',
  coal: '#242422',
  obsidian: '#1a1a1c',
  ebony: '#1f1d1b',
  jet: '#141414',
  ink: '#17171a',
  black: '#171717',
};

interface ModifierSpec {
  sScale?: number;
  sAdd?: number;
  lScale?: number;
  lAdd?: number;
  sTarget?: number;
  lTarget?: number;
  hueShift?: number;
}

// Perceptual HSL transformations for descriptive modifiers
const COLOR_MODIFIERS: Record<string, ModifierSpec> = {
  electric: { sTarget: 100, lTarget: 52 },
  neon: { sTarget: 100, lTarget: 55 },
  fluorescent: { sTarget: 100, lTarget: 56 },
  acid: { sTarget: 98, lTarget: 52 },
  hyper: { sTarget: 100, lTarget: 52 },
  laser: { sTarget: 100, lTarget: 54 },
  vivid: { sScale: 1.35, sAdd: 18, lTarget: 50 },
  vibrant: { sScale: 1.3, sAdd: 16, lTarget: 50 },
  bright: { sAdd: 14, lAdd: 10 },
  bold: { sAdd: 16, lAdd: -2 },
  saturated: { sAdd: 25 },
  intense: { sAdd: 24, lAdd: -4 },
  rich: { sAdd: 16, lAdd: -10 },
  deep: { sAdd: 8, lAdd: -18 },
  dark: { lAdd: -24 },
  darker: { lAdd: -16 },
  dim: { sScale: 0.82, lAdd: -18 },
  shadow: { sScale: 0.72, lAdd: -24 },
  dusky: { sScale: 0.65, lAdd: -14 },
  moody: { sScale: 0.72, lAdd: -14 },
  light: { lAdd: 14, lTarget: 76 },
  lighter: { lAdd: 10 },
  pale: { sScale: 0.68, lTarget: 82 },
  pastel: { sScale: 0.78, lTarget: 80 },
  soft: { sScale: 0.72, lAdd: 8 },
  baby: { sScale: 0.8, lTarget: 82 },
  powder: { sScale: 0.62, lTarget: 80 },
  milky: { sScale: 0.45, lTarget: 86 },
  icy: { sScale: 0.65, lTarget: 83, hueShift: 4 },
  muted: { sScale: 0.52, lAdd: 2 },
  dusty: { sScale: 0.48, lAdd: 6 },
  faded: { sScale: 0.5, lAdd: 14 },
  washed: { sScale: 0.48, lAdd: 18 },
  desaturated: { sScale: 0.35 },
  smoky: { sScale: 0.4, lAdd: -8 },
  vintage: { sScale: 0.58, lAdd: 2, hueShift: -5 },
  antique: { sScale: 0.55, lAdd: -4, hueShift: -6 },
  earthy: { sScale: 0.58, lAdd: -10, hueShift: -8 },
  burnt: { sScale: 0.9, lAdd: -14, hueShift: -10 },
  toasted: { sScale: 0.76, lAdd: -12, hueShift: -8 },
  roasted: { sScale: 0.75, lAdd: -18, hueShift: -6 },
  chalky: { sScale: 0.42, lAdd: 16 },
  stormy: { sScale: 0.48, lAdd: -16 },
  warm: { hueShift: -12, sAdd: 6 },
  cool: { hueShift: 12 },
  fluorescently: { sTarget: 100, lTarget: 56 },
  ultra: { sTarget: 98, lAdd: -4 },
  super: { sAdd: 20, lAdd: 4 },
  very: {},
  slightly: {},
};

const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'of',
  'color',
  'colour',
  'shade',
  'hue',
  'tone',
  'tint',
  'pigment',
  'like',
  'ish',
  'kind',
  'sort',
  'bit',
  'with',
  'and',
  'or',
  'in',
]);

// All known dictionary words for fuzzy typo matching
const KNOWN_COLOR_WORDS = Object.keys(COLOR_KEYWORDS);
const KNOWN_MODIFIER_WORDS = Object.keys(COLOR_MODIFIERS);

export const QUICK_COLOR_FAMILIES: Array<{ label: string; query: string; swatch: string }> = [
  { label: 'Red', query: 'red', swatch: '#c63d3d' },
  { label: 'Lime Yellow', query: 'lime yellow', swatch: '#c4dc24' },
  { label: 'Electric Magenta', query: 'electric magenta', swatch: '#ff00b8' },
  { label: 'Orange', query: 'orange', swatch: '#df6c2c' },
  { label: 'Sage Green', query: 'sage green', swatch: '#8c9c7e' },
  { label: 'Teal', query: 'teal', swatch: '#207578' },
  { label: 'Cobalt Blue', query: 'cobalt blue', swatch: '#1d4ea6' },
  { label: 'Dusty Violet', query: 'dusty violet', swatch: '#78618c' },
  { label: 'Earth', query: 'brown', swatch: '#8b5130' },
  { label: 'Neutral', query: 'gray', swatch: '#82817b' },
];

export function padComboNumber(id: number): string {
  return String(id).padStart(3, '0');
}

export function parseHex(raw: string): [number, number, number] | null {
  const cleaned = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    return [r, g, b];
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    return [r, g, b];
  }
  return null;
}

export function normalizeHex(raw: string): string | null {
  const rgb = parseHex(raw);
  if (!rgb) return null;
  return (
    '#' +
    rgb
      .map((channel) => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, '0'))
      .join('')
  );
}

function rgbToHex(rgb: [number, number, number]): string {
  return (
    '#' +
    rgb
      .map((c) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, '0'))
      .join('')
  );
}

function rgbToHsl([r, g, b]: [number, number, number]): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }
  return [h, s * 100, l * 100];
}

function hslToRgb([h, s, l]: [number, number, number]): [number, number, number] {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (hn < 60) [rp, gp, bp] = [c, x, 0];
  else if (hn < 120) [rp, gp, bp] = [x, c, 0];
  else if (hn < 180) [rp, gp, bp] = [0, c, x];
  else if (hn < 240) [rp, gp, bp] = [0, x, c];
  else if (hn < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];
  return [Math.round((rp + m) * 255), Math.round((gp + m) * 255), Math.round((bp + m) * 255)];
}

// Convert sRGB (0-255) to CIE L*a*b* (D65 reference white)
export function rgbToLab(rgb: [number, number, number]): [number, number, number] {
  const linearize = (v: number): number => {
    const s = v / 255;
    return s > 0.04045 ? Math.pow((s + 0.055) / 1.055, 2.4) : s / 12.92;
  };
  const r = linearize(rgb[0]);
  const g = linearize(rgb[1]);
  const b = linearize(rgb[2]);

  const x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047;
  const y = (r * 0.2126729 + g * 0.7151522 + b * 0.072175) / 1.0;
  const z = (r * 0.0193339 + g * 0.119192 + b * 0.9503041) / 1.08883;

  const f = (t: number): number => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function deltaE76(labA: [number, number, number], labB: [number, number, number]): number {
  const dL = labA[0] - labB[0];
  const da = labA[1] - labB[1];
  const db = labA[2] - labB[2];
  return Math.sqrt(dL * dL + da * da + db * db);
}

export function rgbToHue(rgb: [number, number, number]): number {
  const r = rgb[0] / 255;
  const g = rgb[1] / 255;
  const b = rgb[2] / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta === 0) return 360;
  let hue = 0;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  hue *= 60;
  if (hue < 0) hue += 360;
  return hue;
}

export function relativeLuminance(hex: string): number {
  const rgb = parseHex(hex);
  if (!rgb) return 1;
  const toLin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin(rgb[0]) + 0.7152 * toLin(rgb[1]) + 0.0722 * toLin(rgb[2]);
}

export function contrastInkForHex(hex: string): '#141413' | '#faf9f5' {
  const lum = relativeLuminance(hex);
  const contrastDark = (lum + 0.05) / (0.007 + 0.05);
  const contrastLight = (0.955 + 0.05) / (lum + 0.05);
  return contrastDark >= contrastLight ? '#141413' : '#faf9f5';
}

export function getCombinationById(id: number): WadaCombination | undefined {
  return WADA_COMBINATIONS.find((c) => c.id === id);
}

export function getCombinationsForColor(colorId: number): WadaCombination[] {
  return WADA_COMBINATIONS.filter((c) => c.colorIds.includes(colorId));
}

export function getCombinationsForColors(colorIds: number[]): WadaCombination[] {
  if (colorIds.length === 0) return [];
  const rankMap = new Map<number, number>();
  colorIds.forEach((id, idx) => rankMap.set(id, idx));
  const idSet = new Set(colorIds);

  return WADA_COMBINATIONS.filter((combo) => combo.colorIds.some((id) => idSet.has(id))).sort(
    (a, b) => {
      const bestA = Math.min(
        ...a.colorIds.map((id) => (rankMap.has(id) ? rankMap.get(id)! : Infinity)),
      );
      const bestB = Math.min(
        ...b.colorIds.map((id) => (rankMap.has(id) ? rankMap.get(id)! : Infinity)),
      );
      if (bestA !== bestB) return bestA - bestB;
      return a.id - b.id;
    },
  );
}

export function getRelatedCombinations(combo: WadaCombination, limit = 6): WadaCombination[] {
  const colorSet = new Set(combo.colorIds);
  return WADA_COMBINATIONS.filter((other) => other.id !== combo.id)
    .map((other) => ({
      other,
      shared: other.colorIds.filter((id) => colorSet.has(id)).length,
    }))
    .filter((entry) => entry.shared > 0)
    .sort((a, b) => b.shared - a.shared || a.other.id - b.other.id)
    .slice(0, limit)
    .map((entry) => entry.other);
}

function similarityFromDeltaE(dE: number): number {
  return Math.max(0, Math.min(100, Math.round(100 - dE * 1.05)));
}

function titleCase(str: string): string {
  return str
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const row: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = i - 1;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = row[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return row[b.length];
}

function fuzzyMatchWord(token: string, candidates: string[]): string | null {
  if (token.length < 4) return null;
  const maxDist = token.length >= 6 ? 2 : 1;
  let bestWord: string | null = null;
  let bestDist = maxDist + 1;

  for (const candidate of candidates) {
    if (Math.abs(candidate.length - token.length) > maxDist) continue;
    const d = levenshtein(token, candidate);
    // Reject unrelated words sharing very few characters
    if (d < bestDist) {
      bestDist = d;
      bestWord = candidate;
    }
  }
  return bestWord;
}

function isTransposition(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const diffs: number[] = [];
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) diffs.push(i);
  }
  return (
    diffs.length === 2 &&
    diffs[1] === diffs[0] + 1 &&
    a[diffs[0]] === b[diffs[1]] &&
    a[diffs[1]] === b[diffs[0]]
  );
}

function resolveColorToken(rawToken: string): { canonical: string; hex: string; fuzzy: boolean } | null {
  const cleaned = rawToken.replace(/(?:ish|y)$/i, (match) => (rawToken.length > 5 ? '' : match));
  const candidates = cleaned !== rawToken ? [rawToken, cleaned] : [rawToken];

  for (const tok of candidates) {
    if (COLOR_KEYWORDS[tok]) {
      return { canonical: tok, hex: COLOR_KEYWORDS[tok], fuzzy: false };
    }
  }
  // Check exact transpositions first (e.g. "magneta" -> "magenta")
  for (const known of KNOWN_COLOR_WORDS) {
    if (isTransposition(rawToken, known)) {
      return { canonical: known, hex: COLOR_KEYWORDS[known], fuzzy: true };
    }
  }
  const fuzzy = fuzzyMatchWord(rawToken, KNOWN_COLOR_WORDS);
  if (fuzzy) {
    return { canonical: fuzzy, hex: COLOR_KEYWORDS[fuzzy], fuzzy: true };
  }
  return null;
}

function resolveModifierToken(rawToken: string): { canonical: string; spec: ModifierSpec; fuzzy: boolean } | null {
  if (COLOR_MODIFIERS[rawToken]) {
    return { canonical: rawToken, spec: COLOR_MODIFIERS[rawToken], fuzzy: false };
  }
  for (const known of KNOWN_MODIFIER_WORDS) {
    if (isTransposition(rawToken, known)) {
      return { canonical: known, spec: COLOR_MODIFIERS[known], fuzzy: true };
    }
  }
  const fuzzy = fuzzyMatchWord(rawToken, KNOWN_MODIFIER_WORDS);
  if (fuzzy) {
    return { canonical: fuzzy, spec: COLOR_MODIFIERS[fuzzy], fuzzy: true };
  }
  return null;
}

interface ParsedDescriptiveColor {
  hex: string;
  label: string;
  correctedFrom: string | null;
  hasUnknownWords: boolean;
  isCompound: boolean;
}

function parseDescriptiveColor(rawQuery: string): ParsedDescriptiveColor | null {
  const tokens = rawQuery
    .toLowerCase()
    .replace(/[^a-z\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter((t) => t.length > 0 && !STOP_WORDS.has(t));

  if (tokens.length === 0) return null;

  // Check joined compound key (e.g., "limeyellow" -> "lime yellow" or "hot pink" -> "hotpink")
  const joined = tokens.join('');
  if (COLOR_KEYWORDS[joined]) {
    return {
      hex: COLOR_KEYWORDS[joined],
      label: titleCase(tokens.join(' ')),
      correctedFrom: null,
      hasUnknownWords: false,
      isCompound: tokens.length > 1,
    };
  }

  const matchedColors: Array<{ canonical: string; hex: string; fuzzy: boolean }> = [];
  const matchedModifiers: Array<{ canonical: string; spec: ModifierSpec; fuzzy: boolean }> = [];
  const unknownTokens: string[] = [];
  const labelParts: string[] = [];
  let hadFuzzy = false;

  for (const tok of tokens) {
    const mod = resolveModifierToken(tok);
    if (mod) {
      matchedModifiers.push(mod);
      labelParts.push(mod.canonical);
      if (mod.fuzzy) hadFuzzy = true;
      continue;
    }
    const col = resolveColorToken(tok);
    if (col) {
      matchedColors.push(col);
      labelParts.push(col.canonical);
      if (col.fuzzy) hadFuzzy = true;
      continue;
    }
    unknownTokens.push(tok);
  }

  if (matchedColors.length === 0) {
    return null;
  }

  // Blend multiple color terms in RGB, giving slightly more weight to the final (head) color word
  // e.g. "lime yellow" = 45% lime + 55% yellow -> vivid bright lime-yellow
  let blendedRgb: [number, number, number];
  if (matchedColors.length === 1) {
    blendedRgb = parseHex(matchedColors[0].hex)!;
  } else {
    const weights = matchedColors.map((_, idx) =>
      idx === matchedColors.length - 1 ? 1.25 : 1.0,
    );
    const totalW = weights.reduce((acc, w) => acc + w, 0);
    let r = 0;
    let g = 0;
    let b = 0;
    matchedColors.forEach((col, idx) => {
      const [cr, cg, cb] = parseHex(col.hex)!;
      const w = weights[idx] / totalW;
      r += cr * w;
      g += cg * w;
      b += cb * w;
    });
    blendedRgb = [r, g, b];
  }

  // Apply perceptual HSL modifiers (electric, pastel, dark, burnt, muted, etc.)
  let [h, s, l] = rgbToHsl(blendedRgb);
  for (const mod of matchedModifiers) {
    const spec = mod.spec;
    if (spec.hueShift !== undefined) h += spec.hueShift;
    if (spec.sTarget !== undefined) s = spec.sTarget;
    else {
      if (spec.sScale !== undefined) s *= spec.sScale;
      if (spec.sAdd !== undefined) s += spec.sAdd;
    }
    if (spec.lTarget !== undefined) l = spec.lTarget;
    else {
      if (spec.lScale !== undefined) l *= spec.lScale;
      if (spec.lAdd !== undefined) l += spec.lAdd;
    }
    s = Math.max(0, Math.min(100, s));
    l = Math.max(4, Math.min(97, l));
  }

  const finalHex = rgbToHex(hslToRgb([h, s, l]));
  return {
    hex: finalHex,
    label: titleCase(labelParts.join(' ')),
    correctedFrom: hadFuzzy ? rawQuery.trim() : null,
    hasUnknownWords: unknownTokens.length > 0,
    isCompound: matchedColors.length > 1 || matchedModifiers.length > 0,
  };
}

function detectDirectComboId(query: string): number | null {
  const match = query
    .trim()
    .match(/^(?:no\.?\s*|palette\s*|combination\s*|plate\s*|#)?(\d{1,3})$/i);
  if (!match) return null;
  const num = Number(match[1]);
  if (Number.isInteger(num) && num >= 1 && num <= 348) {
    return num;
  }
  return null;
}

export function searchByResolvedHex(
  rawQuery: string,
  resolved: ResolvedWordColor,
  maxSimilar = 18,
): SearchResult {
  const hex = normalizeHex(resolved.hex) ?? '#80807c';
  const rgb = parseHex(hex)!;
  const targetLab = rgbToLab(rgb);

  const ranked: ColorMatch[] = WADA_COLORS.map((color) => {
    const dE = deltaE76(color.lab, targetLab);
    return {
      color,
      deltaE: dE,
      similarityPct: similarityFromDeltaE(dE),
      matchType: 'hex' as const,
    };
  })
    .sort((a, b) => a.deltaE - b.deltaE)
    .slice(0, maxSimilar);

  return {
    query: rawQuery.trim(),
    targetHex: hex,
    targetLabel: resolved.label,
    targetDescription: resolved.description ?? null,
    targetSource: resolved.source,
    correctedFrom: resolved.correctedFrom ?? null,
    directComboId: null,
    matches: ranked,
    combinations: getCombinationsForColors(ranked.map((m) => m.color.id)),
    isEmptyQuery: false,
    isUnrecognized: false,
    needsInterpretation: false,
    hasCompoundOrUnknownWords: false,
  };
}

export function searchColorsAndCombinations(
  rawQuery: string,
  maxSimilar = 18,
): SearchResult {
  const query = rawQuery.trim();
  if (!query) {
    return {
      query: '',
      targetHex: null,
      targetLabel: null,
      targetDescription: null,
      targetSource: null,
      correctedFrom: null,
      directComboId: null,
      matches: [],
      combinations: [],
      isEmptyQuery: true,
      isUnrecognized: false,
      needsInterpretation: false,
      hasCompoundOrUnknownWords: false,
    };
  }

  // 1. Direct combination plate number (e.g., "42", "No. 120")
  const directComboId = detectDirectComboId(query);
  if (directComboId !== null && !/^#[0-9a-fA-F]{3}$/.test(query)) {
    const combo = getCombinationById(directComboId);
    if (combo) {
      return {
        query,
        targetHex: combo.colors[0].hex,
        targetLabel: `Combination No. ${padComboNumber(directComboId)}`,
        targetDescription: null,
        targetSource: 'plate',
        correctedFrom: null,
        directComboId,
        matches: combo.colors.map((color) => ({
          color,
          deltaE: 0,
          similarityPct: 100,
          matchType: 'exact',
        })),
        combinations: [combo],
        isEmptyQuery: false,
        isUnrecognized: false,
        needsInterpretation: false,
        hasCompoundOrUnknownWords: false,
      };
    }
  }

  // 2. Direct HEX code input (e.g., "#ff00cc", "d97757", "#f0a")
  const parsedHex = normalizeHex(query);
  const looksLikeHex = /^#?[0-9a-fA-F]{3}$/.test(query) || /^#?[0-9a-fA-F]{6}$/.test(query);
  if (
    parsedHex &&
    looksLikeHex &&
    (query.startsWith('#') || query.length === 6 || !COLOR_KEYWORDS[query.toLowerCase()])
  ) {
    return searchByResolvedHex(
      query,
      { hex: parsedHex, label: parsedHex.toUpperCase(), source: 'hex' },
      maxSimilar,
    );
  }

  // 3. Exact or substring match against Sanzo Wada archival pigment names
  const lower = query.toLowerCase();
  const tokens = lower.split(/[\s,-]+/).filter(Boolean);

  const exactArchivalMatch = WADA_COLORS.find((c) => c.name.toLowerCase() === lower);
  const nameMatches = WADA_COLORS.filter((color) => {
    const nameLower = color.name.toLowerCase();
    if (nameLower === lower) return true;
    if (nameLower.includes(lower)) return true;
    return tokens.every((t) => nameLower.includes(t));
  });

  // 4. Natural-language descriptive parser (handles "lime yellow", "electric magneta",
  // "pastel lavender", "burnt terracotta", typos, and 200+ descriptive color terms)
  const descriptive = parseDescriptiveColor(query);

  if (nameMatches.length === 0 && !descriptive) {
    return {
      query,
      targetHex: null,
      targetLabel: null,
      targetDescription: null,
      targetSource: null,
      correctedFrom: null,
      directComboId: null,
      matches: [],
      combinations: [],
      isEmptyQuery: false,
      isUnrecognized: true,
      needsInterpretation: true,
      hasCompoundOrUnknownWords: true,
    };
  }

  let targetHex: string;
  let targetLabel: string;
  let targetLab: [number, number, number];
  let correctedFrom: string | null = null;
  let prioritizePerceptual = false;

  if (exactArchivalMatch) {
    targetHex = exactArchivalMatch.hex;
    targetLabel = exactArchivalMatch.name;
    targetLab = exactArchivalMatch.lab;
  } else if (descriptive && (descriptive.isCompound || nameMatches.length === 0)) {
    // Compound/modified color descriptions like "lime yellow" or "electric magneta"
    // must rank strictly by perceptual closeness to the synthesized target shade!
    targetHex = descriptive.hex;
    targetLabel = descriptive.label;
    targetLab = rgbToLab(parseHex(targetHex)!);
    correctedFrom = descriptive.correctedFrom;
    prioritizePerceptual = true;
  } else if (descriptive && tokens.length === 1) {
    targetHex = descriptive.hex;
    targetLabel = descriptive.label;
    targetLab = rgbToLab(parseHex(targetHex)!);
    correctedFrom = descriptive.correctedFrom;
  } else if (nameMatches.length > 0) {
    targetHex = nameMatches[0].hex;
    targetLabel = nameMatches[0].name;
    targetLab = nameMatches[0].lab;
  } else {
    targetHex = descriptive!.hex;
    targetLabel = descriptive!.label;
    targetLab = rgbToLab(parseHex(targetHex)!);
    correctedFrom = descriptive!.correctedFrom;
    prioritizePerceptual = true;
  }

  const nameMatchIds = new Set(nameMatches.map((c) => c.id));
  const scored: ColorMatch[] = WADA_COLORS.map((color) => {
    const dE = deltaE76(color.lab, targetLab);
    const isExact = color.name.toLowerCase() === lower;
    const isName = nameMatchIds.has(color.id);
    return {
      color,
      deltaE: dE,
      similarityPct: isExact ? 100 : similarityFromDeltaE(dE),
      matchType: isExact ? 'exact' : isName ? 'name' : 'similar',
    };
  });

  let combined: ColorMatch[];
  if (prioritizePerceptual) {
    combined = [...scored].sort((a, b) => a.deltaE - b.deltaE).slice(0, maxSimilar);
  } else {
    const exactList = scored.filter((m) => m.matchType === 'exact');
    const namedList = scored
      .filter((m) => m.matchType === 'name')
      .sort((a, b) => a.deltaE - b.deltaE);
    const similarList = scored
      .filter((m) => m.matchType === 'similar' && m.deltaE <= 42)
      .sort((a, b) => a.deltaE - b.deltaE);
    combined = [...exactList, ...namedList, ...similarList].slice(0, maxSimilar);

    if (combined.length < 12) {
      const seen = new Set(combined.map((m) => m.color.id));
      const fallback = scored
        .filter((m) => !seen.has(m.color.id))
        .sort((a, b) => a.deltaE - b.deltaE)
        .slice(0, 12 - combined.length);
      combined = [...combined, ...fallback];
    }
  }

  return {
    query,
    targetHex,
    targetLabel,
    targetDescription: null,
    targetSource: 'local',
    correctedFrom,
    directComboId: null,
    matches: combined,
    combinations: getCombinationsForColors(combined.map((m) => m.color.id)),
    isEmptyQuery: false,
    isUnrecognized: false,
    needsInterpretation: false,
    hasCompoundOrUnknownWords: Boolean(descriptive?.hasUnknownWords),
  };
}

export function filterCombinations(
  combos: WadaCombination[],
  options: {
    size: CombinationSizeFilter;
    swatchChapter: number | 'all';
    sort: CombinationSort;
  },
): WadaCombination[] {
  let result = combos.filter((combo) => {
    if (options.size !== 'all' && combo.colors.length !== options.size) {
      return false;
    }
    if (
      options.swatchChapter !== 'all' &&
      !combo.colors.some((c) => c.swatch === options.swatchChapter)
    ) {
      return false;
    }
    return true;
  });

  if (options.sort === 'id-asc') {
    result = [...result].sort((a, b) => a.id - b.id);
  } else if (options.sort === 'id-desc') {
    result = [...result].sort((a, b) => b.id - a.id);
  } else if (options.sort === 'count-desc') {
    result = [...result].sort((a, b) => b.colors.length - a.colors.length || a.id - b.id);
  } else if (options.sort === 'hue') {
    result = [...result].sort(
      (a, b) => rgbToHue(a.colors[0].rgb) - rgbToHue(b.colors[0].rgb) || a.id - b.id,
    );
  }

  return result;
}

export function formatPaletteCss(combo: WadaCombination): string {
  const lines = combo.colors.map((c, idx) => {
    const slug = c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return `  --wada-${padComboNumber(combo.id)}-${idx + 1}-${slug}: ${c.hex};`;
  });
  return `:root {\n  /* Sanzo Wada Combination No. ${padComboNumber(combo.id)} */\n${lines.join('\n')}\n}`;
}

export function formatPaletteJson(combo: WadaCombination): string {
  return JSON.stringify(
    {
      combination: combo.id,
      colors: combo.colors.map((c) => ({
        name: c.name,
        hex: c.hex,
        rgb: c.rgb,
        cmyk: c.cmyk,
      })),
    },
    null,
    2,
  );
}

export function formatPaletteHexList(combo: WadaCombination): string {
  return combo.colors.map((c) => c.hex.toUpperCase()).join(', ');
}
