import { describe, it, expect } from 'vitest';
import { validFaces, safeRoute } from '../lib/immersion-bubble';
describe('immersion bubble contract', () => {
  it('requires six distinct faces', () => {
    expect(validFaces(['a','b','c','d','e','f'])).toBe(true);
    expect(validFaces(['a','a','c','d','e','f'])).toBe(false);
    expect(validFaces(['a'])).toBe(false);
    expect(validFaces(null)).toBe(false);
  });
  it('requires local routes', () => {
    expect(safeRoute('../rotas/')).toBe(true);
    expect(safeRoute('javascript:alert(1)')).toBe(false);
    expect(safeRoute(' javascript:alert(1)')).toBe(false);
    expect(safeRoute('//example.com')).toBe(false);
  });
});
