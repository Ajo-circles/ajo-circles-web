import { describe, expect, it } from 'vitest';

import {
  formatAmount,
  formatCountdown,
  formatPeriod,
  ordinal,
  parseAmount,
  shortAddress,
} from './format';

describe('formatAmount', () => {
  it('formats 7-decimal base units', () => {
    expect(formatAmount(100_000_000n)).toBe('10');
    expect(formatAmount(12_345_678n)).toBe('1.23');
    expect(formatAmount('5000000')).toBe('0.5');
    expect(formatAmount(0n)).toBe('0');
    expect(formatAmount(12_345_670_000_000n)).toBe('1,234,567');
    expect(formatAmount(-5_000_000n)).toBe('-0.5');
  });

  it('respects maxFraction', () => {
    expect(formatAmount(12_345_678n, { maxFraction: 7 })).toBe('1.2345678');
    expect(formatAmount(12_345_678n, { maxFraction: 0 })).toBe('1');
  });
});

describe('parseAmount', () => {
  it('parses decimal strings to base units', () => {
    expect(parseAmount('10')).toBe(100_000_000n);
    expect(parseAmount('0.5')).toBe(5_000_000n);
    expect(parseAmount('1.2345678')).toBe(12_345_678n);
    expect(parseAmount(' 1,000 ')).toBe(10_000_000_000n);
    expect(parseAmount('3.')).toBe(30_000_000n);
    expect(parseAmount('0')).toBe(0n);
  });

  it('rejects invalid input', () => {
    for (const bad of ['', 'abc', '-1', '1.23456789', '1e5', '.5.5']) {
      expect(parseAmount(bad)).toBeNull();
    }
  });

  it('round-trips with formatAmount', () => {
    expect(formatAmount(parseAmount('42.25')!)).toBe('42.25');
  });
});

describe('formatPeriod', () => {
  it.each([
    [60, '1 minute'],
    [300, '5 minutes'],
    [86_400, '1 day'],
    [604_800, '1 week'],
    [1_209_600, '2 weeks'],
    [2_592_000, '1 month'],
    [90_000, '25 hours'],
    [61, '61 seconds'],
  ])('%i seconds -> %s', (secs, text) => {
    expect(formatPeriod(secs)).toBe(text);
  });
});

describe('formatCountdown', () => {
  it('formats remaining and overdue time', () => {
    expect(formatCountdown(65_000)).toBe('1m 05s');
    expect(formatCountdown(2 * 3_600_000 + 15 * 60_000)).toBe('2h 15m');
    expect(formatCountdown(3 * 86_400_000 + 4 * 3_600_000)).toBe('3d 4h');
    expect(formatCountdown(-90_000)).toBe('1m 30s overdue');
  });
});

describe('misc', () => {
  it('shortens addresses', () => {
    expect(shortAddress('GDQ3KGAULUTGZRSOSXE4QKDAZX55X3UN6BGSZDUZANYFWS4FGHVMCQKR')).toBe(
      'GDQ3…CQKR',
    );
    expect(shortAddress('GABC')).toBe('GABC');
  });

  it('builds ordinals', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 101].map(ordinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '13th',
      '21st',
      '22nd',
      '101st',
    ]);
  });
});
