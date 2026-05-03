import { describe, it, expect } from 'vitest';
import { findNearestSpot, sortSpotsByDistance } from '@/composables/useNearestSpot.js';

const spots = [
  { id: 'a', lat: 37.5, lng: 121.4 },  // ~ 烟台市中心
  { id: 'b', lat: 37.8, lng: 120.7 },  // ~ 蓬莱
  { id: 'c', lat: 37.6, lng: 121.0 }   // 中间
];

describe('findNearestSpot', () => {
  it('returns the closest spot to user location', () => {
    // 用户在烟台市中心附近
    const nearest = findNearestSpot(37.51, 121.41, spots);
    expect(nearest.id).toBe('a');
    expect(nearest.distKm).toBeGreaterThan(0);
    expect(nearest.distKm).toBeLessThan(5);
  });

  it('returns null for empty list', () => {
    expect(findNearestSpot(37.5, 121.4, [])).toBeNull();
  });
});

describe('sortSpotsByDistance', () => {
  it('returns spots sorted ascending by distance, with distKm attached', () => {
    const sorted = sortSpotsByDistance(37.51, 121.41, spots);
    expect(sorted[0].id).toBe('a');
    expect(sorted[1].id).toBe('c');
    expect(sorted[2].id).toBe('b');
    sorted.forEach((s) => expect(typeof s.distKm).toBe('number'));
  });
});
