import { describe, expect, it } from 'vitest';
import { brandAppears, editDistance, normalizeLabel } from '../../src/domain/lookalike';

describe('editDistance', () => {
  it('counts insertions, deletions and changes', () => {
    expect(editDistance('chevening', 'chevening')).toBe(0);
    expect(editDistance('chevenning', 'chevening')).toBe(1);
    expect(editDistance('kitten', 'sitting')).toBe(3);
    expect(editDistance('', 'abc')).toBe(3);
  });
  it('counts swapping two neighbouring letters as one edit', () => {
    expect(editDistance('chveening', 'chevening')).toBe(1);
  });
});

describe('normalizeLabel', () => {
  it('maps look-alike characters and drops hyphens', () => {
    expect(normalizeLabel('vfsg1obal')).toBe(normalizeLabel('vfsglobal'));
    expect(normalizeLabel('ch3v3ning')).toBe(normalizeLabel('chevening'));
    expect(normalizeLabel('rnicrosoft')).toBe(normalizeLabel('microsoft'));
    expect(normalizeLabel('us-embassy')).toBe('usembassy');
  });
});

describe('brandAppears', () => {
  it('finds a long brand anywhere in the label', () => {
    expect(brandAppears('apply-chevening-now', 'chevening')).toBe(true);
  });
  it('finds a short brand as its own word', () => {
    expect(brandAppears('hec-scholarship', 'hec')).toBe(true);
  });
  it('finds a short brand joined to a lure word', () => {
    expect(brandAppears('hecportal', 'hec')).toBe(true);
    expect(brandAppears('visavfs', 'vfs')).toBe(true);
  });
  it('ignores a short brand hidden inside an unrelated word (v1 test)', () => {
    expect(brandAppears('checkersportal', 'hec')).toBe(false);
  });
});
