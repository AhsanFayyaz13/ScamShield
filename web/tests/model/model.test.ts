import { describe, expect, it } from 'vitest';
import { loadModels, parseScoring } from '../../src/model/load';
import { scoreText, wordNgrams, type TextModel } from '../../src/model/textModel';
import parity from '../fixtures/text-model-parity.json';
import { buildAccuracy } from '../../src/report/accuracy';
import { buildReport } from '../../src/report/model';
import { WEIGHTS, analyze } from '../../src/rules/score';

// Invented weights, only to test the arithmetic.
const learned = {
  weights: Object.fromEntries(Object.keys(WEIGHTS).map((id) => [id, 1])),
  intercept: -2,
  mediumFrom: 30,
  highFrom: 70,
};

describe('learned weights', () => {
  const scoring = parseScoring(learned)!;
  it('scores with the sigmoid of the intercept plus matched weights', () => {
    const analysis = analyze('Please pay the registration fee.', scoring);
    expect(analysis.score).toBe(Math.round(100 / (1 + Math.exp(1))));
    expect(analysis.band).toBe('Low');
  });
  it('rejects a file with a missing rule', () => {
    expect(parseScoring({ ...learned, weights: { fees: 1 } })).toBeUndefined();
    expect(parseScoring(null)).toBeUndefined();
  });
  it('tells the report to show the starting value', () => {
    expect(buildReport('Please pay the registration fee.', { scoring }).startingValue).toBe(-2);
    expect(buildReport('Please pay the registration fee.').startingValue).toBeNull();
  });
});

describe('text model', () => {
  it('makes the same n-grams as scikit-learn char_wb', () => {
    expect(wordNgrams('ab')).toEqual([' ab', 'ab ', ' ab ']);
    expect(wordNgrams('a')).toEqual([' a ']);
  });
  it('is shown beside the rule score and does not change it', () => {
    const textModel = { ngrams: { fee: [1, 5] as [number, number] }, intercept: 0, threshold: 0.5 };
    const plain = buildReport('There is a fee here.');
    const report = buildReport('There is a fee here.', { textModel });
    expect(report.score).toBe(plain.score);
    expect(report.secondOpinion?.words).toEqual(['fee']);
    expect(report.secondOpinion?.disagreement).toContain('disagree');
  });
});

describe('loading', () => {
  it('uses nothing when the files are absent', async () => {
    const fetcher = async () => new Response('not found', { status: 404 });
    expect(await loadModels(fetcher)).toEqual({ scoring: undefined, textModel: undefined });
  });
});

describe('accuracy page', () => {
  it('says so when nothing has been measured', () => {
    expect(buildAccuracy(null).summary).toContain('Not yet measured');
    expect(buildAccuracy(null).tables).toEqual([]);
  });
});

describe('parity with Python', () => {
  // Written by ml/tests/test_pipeline.py from scikit-learn's own predictions.
  const model = parity.model as unknown as TextModel;
  it.each(parity.samples.map((text, i) => [text, parity.expected[i]!] as const))('scores "%s" the same', (text, expected) => {
    expect(scoreText(model, text).probability).toBeCloseTo(expected, 6);
  });
});
