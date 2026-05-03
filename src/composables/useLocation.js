export const YANTAI_FALLBACK = { lng: 121.3914, lat: 37.5394 };

const TIMEOUT_MS = 5000;

export function getCurrentLocation() {
  // Runtime detection: prefer uni global if present (MP), else fall back to navigator (H5)
  // #ifdef MP-WEIXIN
  if (typeof uni !== 'undefined' && uni.getLocation) {
    return new Promise((resolve, reject) => {
      uni.getLocation({
        type: 'gcj02',
        success: (res) => resolve({ lat: res.latitude, lng: res.longitude, source: 'gcj02' }),
        fail: (err) => reject({ reason: err.errMsg?.includes('deny') ? 'denied' : 'fail', raw: err })
      });
    });
  }
  // #endif

  // #ifdef H5
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject({ reason: 'unsupported' });
      return;
    }
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject({ reason: 'timeout' });
    }, TIMEOUT_MS);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, source: 'wgs84' });
      },
      (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject({ reason: err.code === 1 ? 'denied' : 'fail', raw: err });
      }
    );
  });
  // #endif
}
