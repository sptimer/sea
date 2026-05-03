import { describe, it, expect, vi } from 'vitest';
import { getTodayTides, getTideWindowsForSpot } from '@/composables/useTide.js';

vi.mock('@/data/tides/yantai.json', () => ({
  default: {
    yantai: {
      name: '烟台港',
      data: {
        '2026-05-03': [
          { time: '10:35', type: 'low', height: 0.4 }
        ]
      }
    }
  }
}));
vi.mock('@/data/tides/penglai.json', () => ({ default: { penglai: { name: '蓬莱', data: {} } } }));
vi.mock('@/data/tides/longkou.json', () => ({ default: { longkou: { name: '龙口', data: {} } } }));
vi.mock('@/data/tides/weihai-west.json', () => ({ default: { 'weihai-west': { name: '威海西', data: {} } } }));

describe('getTodayTides', () => {
  it('returns tides for given station and date', () => {
    const tides = getTodayTides('yantai', '2026-05-03');
    expect(tides).toHaveLength(1);
    expect(tides[0].time).toBe('10:35');
  });

  it('returns empty array for unknown date', () => {
    expect(getTodayTides('yantai', '2099-01-01')).toEqual([]);
  });

  it('returns empty array for unknown station (graceful)', () => {
    expect(getTodayTides('nonexistent', '2026-05-03')).toEqual([]);
  });
});

describe('getTideWindowsForSpot', () => {
  it('builds windows from spot.tideStation and current date', () => {
    const spot = { id: 'x', tideStation: 'yantai' };
    const windows = getTideWindowsForSpot(spot, '2026-05-03');
    expect(windows).toHaveLength(1);
    expect(windows[0].lowTime).toBe('10:35');
  });

  it('returns empty when station has no data for date', () => {
    const spot = { id: 'x', tideStation: 'penglai' };
    expect(getTideWindowsForSpot(spot, '2026-05-03')).toEqual([]);
  });
});
