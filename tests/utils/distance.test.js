import { describe, it, expect } from 'vitest';
import { haversineKm } from '@/utils/distance.js';

describe('haversineKm', () => {
  it('returns 0 for the same point', () => {
    expect(haversineKm(37.5, 121.4, 37.5, 121.4)).toBe(0);
  });

  it('computes ~111km for 1 degree of latitude', () => {
    const d = haversineKm(37.0, 121.0, 38.0, 121.0);
    expect(d).toBeGreaterThan(110);
    expect(d).toBeLessThan(112);
  });

  it('computes distance between yantai and penglai (~57km)', () => {
    // 烟台港 ~ (121.39, 37.54), 蓬莱阁 ~ (120.76, 37.82)
    const d = haversineKm(37.54, 121.39, 37.82, 120.76);
    expect(d).toBeGreaterThan(50);
    expect(d).toBeLessThan(70);
  });

  it('is symmetric', () => {
    const a = haversineKm(37.5, 121.4, 38.0, 122.0);
    const b = haversineKm(38.0, 122.0, 37.5, 121.4);
    expect(a).toBeCloseTo(b, 6);
  });
});
