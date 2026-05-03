import { describe, it, expect } from 'vitest';
import { computeTideWindows, classifyWindow } from '@/utils/tide-windows.js';

describe('computeTideWindows', () => {
  it('produces one window per low tide', () => {
    const tides = [
      { time: '04:12', type: 'high', height: 2.8 },
      { time: '10:35', type: 'low',  height: 0.4 },
      { time: '16:48', type: 'high', height: 2.6 },
      { time: '22:51', type: 'low',  height: 0.6 }
    ];
    const windows = computeTideWindows(tides, '2026-05-03');
    expect(windows).toHaveLength(2);
  });

  it('window starts 90 min before low and ends 30 min after', () => {
    const tides = [{ time: '10:35', type: 'low', height: 0.4 }];
    const [w] = computeTideWindows(tides, '2026-05-03');
    expect(w.start.toISOString()).toBe('2026-05-03T01:05:00.000Z'); // 09:05 +0800
    expect(w.end.toISOString()).toBe('2026-05-03T03:05:00.000Z');   // 11:05 +0800
    expect(w.lowTime).toBe('10:35');
    expect(w.height).toBe(0.4);
  });

  it('handles low tide before 01:30 (window starts previous day)', () => {
    const tides = [{ time: '00:29', type: 'low', height: 0.4 }];
    const [w] = computeTideWindows(tides, '2026-05-06');
    // 00:29 - 90min = 22:59 of previous day
    expect(w.start.toISOString()).toBe('2026-05-05T14:59:00.000Z'); // 22:59 +0800 = 14:59 UTC
  });

  it('ignores high tides', () => {
    const tides = [
      { time: '06:00', type: 'high', height: 3.0 },
      { time: '18:00', type: 'high', height: 2.8 }
    ];
    expect(computeTideWindows(tides, '2026-05-03')).toEqual([]);
  });
});

describe('classifyWindow', () => {
  const w = {
    start: new Date('2026-05-03T01:05:00Z'), // 09:05 +0800
    end:   new Date('2026-05-03T03:05:00Z')  // 11:05 +0800
  };

  it('returns "active" when now is inside window', () => {
    const now = new Date('2026-05-03T02:00:00Z'); // 10:00 +0800
    expect(classifyWindow(w, now)).toBe('active');
  });

  it('returns "upcoming" when now is before window', () => {
    const now = new Date('2026-05-03T00:00:00Z'); // 08:00 +0800
    expect(classifyWindow(w, now)).toBe('upcoming');
  });

  it('returns "past" when now is after window', () => {
    const now = new Date('2026-05-03T05:00:00Z'); // 13:00 +0800
    expect(classifyWindow(w, now)).toBe('past');
  });
});
