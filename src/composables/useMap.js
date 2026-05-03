let loadPromise = null;

const AMAP_VERSION = '2.0';
const AMAP_PLUGINS = ['AMap.Geolocation', 'AMap.Marker'];

export function loadAMap(key = import.meta.env.VITE_AMAP_KEY) {
  // Mini-program: no SDK to load (uses native <map> component)
  // #ifdef MP-WEIXIN
  if (typeof uni !== 'undefined' && typeof window === 'undefined') {
    return Promise.resolve(null);
  }
  // #endif

  // #ifdef H5
  if (loadPromise) return loadPromise;
  if (!key) {
    return Promise.reject(new Error('VITE_AMAP_KEY not configured'));
  }

  loadPromise = new Promise((resolve, reject) => {
    if (window.AMap) {
      resolve(window.AMap);
      return;
    }
    const script = document.createElement('script');
    script.src = `https://webapi.amap.com/maps?v=${AMAP_VERSION}&key=${key}&plugin=${AMAP_PLUGINS.join(',')}`;
    script.async = true;
    script.onload = () => resolve(window.AMap);
    script.onerror = () => {
      loadPromise = null;
      reject(new Error('Failed to load AMap SDK'));
    };
    document.head.appendChild(script);
  });
  return loadPromise;
  // #endif
}

export function clearAMapCache() {
  loadPromise = null;
}
