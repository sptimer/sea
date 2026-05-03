import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getCurrentLocation, YANTAI_FALLBACK } from '@/composables/useLocation.js';

describe('getCurrentLocation (H5)', () => {
  beforeEach(() => {
    vi.stubGlobal('navigator', {
      geolocation: {
        getCurrentPosition: vi.fn()
      }
    });
  });

  it('resolves with WGS84 coords on success', async () => {
    navigator.geolocation.getCurrentPosition.mockImplementation((ok) =>
      ok({ coords: { latitude: 37.5, longitude: 121.4 } })
    );
    const loc = await getCurrentLocation();
    expect(loc).toEqual({ lat: 37.5, lng: 121.4, source: 'wgs84' });
  });

  it('rejects with reason "denied" on PERMISSION_DENIED', async () => {
    navigator.geolocation.getCurrentPosition.mockImplementation((_, fail) =>
      fail({ code: 1, message: 'denied' })
    );
    await expect(getCurrentLocation()).rejects.toMatchObject({ reason: 'denied' });
  });

  it('rejects with reason "timeout" after 5s', async () => {
    vi.useFakeTimers();
    navigator.geolocation.getCurrentPosition.mockImplementation(() => {
      // never call back
    });
    const p = getCurrentLocation();
    vi.advanceTimersByTime(5100);
    await expect(p).rejects.toMatchObject({ reason: 'timeout' });
    vi.useRealTimers();
  });
});

describe('YANTAI_FALLBACK', () => {
  it('points to yantai city center', () => {
    expect(YANTAI_FALLBACK.lat).toBeCloseTo(37.5394, 3);
    expect(YANTAI_FALLBACK.lng).toBeCloseTo(121.3914, 3);
  });
});
