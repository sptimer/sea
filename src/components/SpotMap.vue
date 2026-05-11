<script setup>
import { onMounted, ref, watch } from 'vue';
import { loadAMap } from '@/composables/useMap.js';
import { wgs84ToGcj02 } from '@/utils/coord.js';

const props = defineProps({
  spots: { type: Array, default: () => [] },
  userLocation: { type: Object, default: null }, // { lat, lng, source: 'wgs84'|'gcj02' }
  selectedSpotId: { type: String, default: null }
});
const emit = defineEmits(['markerClick', 'mapReady']);

const mapElId = `amap-${Math.random().toString(36).slice(2, 9)}`;
const errorMsg = ref('');
let mapInstance = null;
let userMarker = null;
const spotMarkers = new Map();

// 烟台中心兜底
const YANTAI_CENTER = [121.3914, 37.5394];

async function initMap() {
  try {
    const AMap = await loadAMap();
    // Mini-program path returns null (uses native <map> component instead).
    // Bail out on H5 if AMap somehow loaded as null too — surfaces as map error.
    if (!AMap) return;
    mapInstance = new AMap.Map(mapElId, {
      zoom: 11,
      center: YANTAI_CENTER,
      viewMode: '2D'
    });
    renderSpots(AMap);
    renderUser(AMap);
    fitView();
    emit('mapReady', mapInstance);
  } catch (e) {
    errorMsg.value = e?.message || '地图加载失败';
  }
}

function renderSpots(AMap) {
  spotMarkers.forEach((m) => m.setMap(null));
  spotMarkers.clear();
  props.spots.forEach((s) => {
    const marker = new AMap.Marker({
      position: [s.lng, s.lat],
      title: s.name,
      label: { content: s.name, direction: 'top' }
    });
    marker.on('click', () => emit('markerClick', s));
    marker.setMap(mapInstance);
    spotMarkers.set(s.id, marker);
  });
}

function renderUser(AMap) {
  if (!props.userLocation || !mapInstance) return;
  const { lat, lng, source } = props.userLocation;
  const [gcjLng, gcjLat] = source === 'wgs84' ? wgs84ToGcj02(lng, lat) : [lng, lat];
  if (userMarker) userMarker.setMap(null);
  userMarker = new AMap.Marker({
    position: [gcjLng, gcjLat],
    content: '<div class="user-dot"></div>',
    offset: new AMap.Pixel(-8, -8)
  });
  userMarker.setMap(mapInstance);
}

function fitView() {
  if (!mapInstance) return;
  const overlays = [...spotMarkers.values()];
  if (userMarker) overlays.push(userMarker);
  if (overlays.length > 0) mapInstance.setFitView(overlays, false, [80, 80, 80, 80]);
}

function panToSpot(spotId) {
  const marker = spotMarkers.get(spotId);
  if (marker && mapInstance) {
    mapInstance.setZoomAndCenter(13, marker.getPosition(), false, 500);
  }
}

watch(() => props.userLocation, async () => {
  if (mapInstance) {
    const AMap = await loadAMap();
    if (!AMap) return;
    renderUser(AMap);
  }
});

watch(() => props.selectedSpotId, (id) => {
  if (id) panToSpot(id);
});

onMounted(initMap);

defineExpose({ panToSpot });
</script>

<template>
  <view class="map-wrapper">
    <view v-if="errorMsg" class="error">
      <text>{{ errorMsg }}</text>
      <button class="retry" @click="initMap">重试</button>
    </view>
    <view v-else :id="mapElId" class="map" />
  </view>
</template>

<style>
/* user-dot 是注入到 AMap 的 HTML，需要全局样式 */
.user-dot {
  width: 16px;
  height: 16px;
  background: #1a73e8;
  border: 3px solid #fff;
  border-radius: 50%;
  box-shadow: 0 0 0 4px rgba(26, 115, 232, 0.3);
}
</style>

<style scoped>
.map-wrapper { position: relative; width: 100%; height: 100%; }
.map { width: 100%; height: 100%; }
.error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 24rpx;
  color: #c44;
}
.retry {
  padding: 12rpx 32rpx;
  background: #1a73e8;
  color: #fff;
  border: none;
  border-radius: 8rpx;
}
</style>
