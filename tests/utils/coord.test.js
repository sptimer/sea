import { describe, it, expect } from 'vitest';
import { wgs84ToGcj02, isOutOfChina } from '@/utils/coord.js';

describe('wgs84ToGcj02', () => {
  it('converts a Beijing WGS84 point to GCJ-02 with sub-km offset', () => {
    // 天安门 WGS84 ~ (116.391, 39.907)
    const [lng, lat] = wgs84ToGcj02(116.391, 39.907);
    expect(lng).not.toBe(116.391);
    expect(lat).not.toBe(39.907);
    expect(Math.abs(lng - 116.391)).toBeLessThan(0.01);
    expect(Math.abs(lat - 39.907)).toBeLessThan(0.01);
  });

  it('returns input unchanged for points outside china', () => {
    // 东京 ~ (139.69, 35.69)
    const [lng, lat] = wgs84ToGcj02(139.69, 35.69);
    expect(lng).toBe(139.69);
    expect(lat).toBe(35.69);
  });
});

describe('isOutOfChina', () => {
  it('returns false for Beijing', () => {
    expect(isOutOfChina(116.391, 39.907)).toBe(false);
  });
  it('returns true for Tokyo', () => {
    expect(isOutOfChina(139.69, 35.69)).toBe(true);
  });
});
