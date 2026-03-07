import { describe, it, expect } from 'vitest';
import { categories, getCategoryInfo } from '../src/categories.js';

describe('categories', () => {
  it('has 6 categories', () => {
    expect(categories).toHaveLength(6);
  });

  it('each category has required fields', () => {
    categories.forEach(cat => {
      expect(cat).toHaveProperty('id');
      expect(cat).toHaveProperty('label');
      expect(cat).toHaveProperty('color');
      expect(cat).toHaveProperty('icon');
    });
  });
});

describe('getCategoryInfo', () => {
  it('returns correct category for valid ID', () => {
    expect(getCategoryInfo('work').label).toBe('Delo');
    expect(getCategoryInfo('health').label).toBe('Zdravje');
  });

  it('returns last category (other) for unknown ID', () => {
    const result = getCategoryInfo('nonexistent');
    expect(result.id).toBe('other');
  });

  it('returns last category for undefined', () => {
    const result = getCategoryInfo(undefined);
    expect(result.id).toBe('other');
  });
});
