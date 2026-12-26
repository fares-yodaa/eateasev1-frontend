import { describe, it, expect } from 'vitest';
import { jd, pct, dayName, validatePassword, validEmail } from './format.js';

describe('format.js', () => {
  it('jd prints JOD with 2 decimals', () => {
    expect(jd(3.2)).toBe('JD 3.20');
    expect(jd('12.345')).toBe('JD 12.35');
    expect(jd(undefined)).toBe('JD 0.00');
  });

  it('pct stays between 0 and 100', () => {
    expect(pct(50, 200)).toBe(25);
    expect(pct(300, 200)).toBe(100);
    expect(pct(5, 0)).toBe(0);
  });

  it('dayName knows about week 2', () => {
    expect(dayName(0)).toBe('Monday');
    expect(dayName(8)).toBe('Tuesday (wk 2)');
  });

  it('password + email rules match the server', () => {
    expect(validatePassword('short1')).toMatch(/8/);
    expect(validatePassword('longpassword')).toMatch(/number/);
    expect(validatePassword('abc12345')).toBeNull();

    expect(validEmail('lina@example.com')).toBe(true);
    expect(validEmail('lina@')).toBe(false);
  });
});