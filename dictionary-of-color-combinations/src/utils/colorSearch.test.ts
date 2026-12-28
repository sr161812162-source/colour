import test from 'node:test';
import assert from 'node:assert/strict';
import { WADA_COLORS, WADA_COMBINATIONS } from '../data/sanzoWada';
import {
  contrastInkForHex,
  filterCombinations,
  formatPaletteCss,
  getCombinationsForColor,
  normalizeHex,
  padComboNumber,
  searchByResolvedHex,
  searchColorsAndCombinations,
} from './colorSearch';

test('dataset includes exactly 159 colors and 348 combinations', () => {
  assert.equal(WADA_COLORS.length, 159);
  assert.equal(WADA_COMBINATIONS.length, 348);
  assert.equal(WADA_COMBINATIONS[0].id, 1);
  assert.equal(WADA_COMBINATIONS[347].id, 348);

  const twoCount = WADA_COMBINATIONS.filter((c) => c.colors.length === 2).length;
  const threeCount = WADA_COMBINATIONS.filter((c) => c.colors.length === 3).length;
  const fourCount = WADA_COMBINATIONS.filter((c) => c.colors.length === 4).length;
  assert.equal(twoCount, 120);
  assert.equal(threeCount, 120);
  assert.equal(fourCount, 108);
});

test('searching "red" finds matching and perceptually similar red shades and combinations', () => {
  const result = searchColorsAndCombinations('red');
  assert.equal(result.isUnrecognized, false);
  assert.equal(result.isEmptyQuery, false);
  assert.ok(result.matches.length >= 10);
  assert.ok(
    result.matches.some((m) => m.color.name.toLowerCase().includes('red')),
    'should include colors named red',
  );
  assert.ok(result.combinations.length > 0);
  const matchIds = new Set(result.matches.map((m) => m.color.id));
  assert.ok(
    result.combinations.every((combo) => combo.colorIds.some((id) => matchIds.has(id))),
  );
});

test('searching compound phrase "lime yellow" blends hues and returns closest yellow-green pigments', () => {
  const result = searchColorsAndCombinations('lime yellow');
  assert.equal(result.isUnrecognized, false);
  assert.equal(result.targetLabel, 'Lime Yellow');
  assert.ok(result.targetHex);
  assert.ok(result.matches.length >= 12);
  assert.ok(result.combinations.length > 0);
  // First several matches should be strictly sorted by ascending deltaE
  for (let i = 1; i < result.matches.length; i++) {
    assert.ok(result.matches[i].deltaE >= result.matches[i - 1].deltaE);
  }
});

test('searching misspelled "electric magneta" corrects typo and boosts vivid magenta', () => {
  const result = searchColorsAndCombinations('electric magneta');
  assert.equal(result.isUnrecognized, false);
  assert.equal(result.targetLabel, 'Electric Magenta');
  assert.equal(result.correctedFrom, 'electric magneta');
  assert.ok(result.targetHex);
  assert.ok(result.matches.length >= 12);
  assert.ok(result.combinations.length > 0);
});

test('searching descriptive modifier phrases resolves distinct shades', () => {
  const darkForest = searchColorsAndCombinations('dark forest green');
  const pastelMint = searchColorsAndCombinations('pastel mint');
  const burntTerracotta = searchColorsAndCombinations('burnt terracotta');
  assert.equal(darkForest.isUnrecognized, false);
  assert.equal(pastelMint.isUnrecognized, false);
  assert.equal(burntTerracotta.isUnrecognized, false);
  assert.notEqual(darkForest.targetHex, pastelMint.targetHex);
  assert.ok(burntTerracotta.matches.length > 0);
});

test('poetic and partial-unknown phrases trigger AI resolution on submit', () => {
  const partial = searchColorsAndCombinations('matcha latte foam');
  assert.equal(partial.hasCompoundOrUnknownWords, true);

  const poetic = searchColorsAndCombinations('wet asphalt alley');
  assert.equal(poetic.hasCompoundOrUnknownWords, true);
  assert.equal(poetic.needsInterpretation, true);
});

test('searchByResolvedHex maps an AI-resolved hex strictly to closest archival pigments', () => {
  const result = searchByResolvedHex('dried eucalyptus leaf', {
    hex: '#6d8b74',
    label: 'Dried Eucalyptus',
    description: 'Muted grey-green botanical leaf tone.',
    source: 'ai',
  });
  assert.equal(result.targetSource, 'ai');
  assert.equal(result.targetLabel, 'Dried Eucalyptus');
  assert.equal(result.targetHex, '#6d8b74');
  assert.equal(result.isUnrecognized, false);
  assert.ok(result.matches.length >= 12);
  assert.ok(result.combinations.length > 0);
  for (let i = 1; i < result.matches.length; i++) {
    assert.ok(result.matches[i].deltaE >= result.matches[i - 1].deltaE);
  }
});

test('searching a hex code returns nearest colors ordered by ascending deltaE', () => {
  const result = searchColorsAndCombinations('#d97757');
  assert.equal(result.isUnrecognized, false);
  assert.equal(result.targetHex, '#d97757');
  assert.ok(result.matches.length > 0);
  for (let i = 1; i < result.matches.length; i++) {
    assert.ok(result.matches[i].deltaE >= result.matches[i - 1].deltaE);
  }
});

test('searching a combination number returns that exact palette', () => {
  const result = searchColorsAndCombinations('No. 42');
  assert.equal(result.directComboId, 42);
  assert.equal(result.combinations.length, 1);
  assert.equal(result.combinations[0].id, 42);
});

test('searching nonsense returns unrecognized empty result and flags interpretation', () => {
  const result = searchColorsAndCombinations('zxqvplm9999');
  assert.equal(result.isUnrecognized, true);
  assert.equal(result.needsInterpretation, true);
  assert.equal(result.matches.length, 0);
  assert.equal(result.combinations.length, 0);
});

test('filtering combinations by size yields exact historical counts', () => {
  assert.equal(
    filterCombinations(WADA_COMBINATIONS, { size: 2, swatchChapter: 'all', sort: 'id-asc' }).length,
    120,
  );
  assert.equal(
    filterCombinations(WADA_COMBINATIONS, { size: 3, swatchChapter: 'all', sort: 'id-asc' }).length,
    120,
  );
  assert.equal(
    filterCombinations(WADA_COMBINATIONS, { size: 4, swatchChapter: 'all', sort: 'id-asc' }).length,
    108,
  );
});

test('per-color combination lookup returns non-empty valid combinations', () => {
  const firstColor = WADA_COLORS[0];
  const combos = getCombinationsForColor(firstColor.id);
  assert.equal(combos.length, firstColor.combinations.length);
  assert.ok(combos.every((c) => c.colorIds.includes(firstColor.id)));
});

test('utility helpers normalize hex, pad numbers, choose readable ink, and format CSS', () => {
  assert.equal(normalizeHex('#F0A'), '#ff00aa');
  assert.equal(normalizeHex('invalid'), null);
  assert.equal(padComboNumber(7), '007');
  assert.equal(padComboNumber(348), '348');
  assert.equal(contrastInkForHex('#faf9f5'), '#141413');
  assert.equal(contrastInkForHex('#141413'), '#faf9f5');
  const css = formatPaletteCss(WADA_COMBINATIONS[0]);
  assert.ok(css.includes('--wada-001-1-'));
});
