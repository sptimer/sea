<script setup>
import { ref, computed, onMounted } from 'vue';
import SpotMap from '@/components/SpotMap.vue';
import SpotDetailDrawer from '@/components/SpotDetailDrawer.vue';
import { getCurrentLocation, YANTAI_FALLBACK } from '@/composables/useLocation.js';
import { findNearestSpot, sortSpotsByDistance } from '@/composables/useNearestSpot.js';
import { wgs84ToGcj02, isOutOfChina } from '@/utils/coord.js';
import spots from '@/data/spots.json';

const userLocation = ref(null);          // { lat, lng, source }
const locationDenied = ref(false);
const outsideYantai = ref(false);
const isLocating = ref(false);
const selectedSpot = ref(null);
const selectedSpotId = computed(() => selectedSpot.value?.id || null);

const userDistanceToSelected = computed(() => {
  if (!userLocation.value || !selectedSpot.value) return null;
  const sorted = sortSpotsByDistance(
    userLocation.value.lat,
    userLocation.value.lng,
    [selectedSpot.value]
  );
  return sorted[0].distKm;
});

async function tryLocate() {
  isLocating.value = true;
  try {
    const loc = await getCurrentLocation();
    userLocation.value = loc;
    // 粗略判断是否在烟台范围（121°-122°E, 37°-38°N）
    if (loc.lng < 120.5 || loc.lng > 122.5 || loc.lat < 36.8 || loc.lat > 38.2) {
      outsideYantai.value = true;
    }
  } catch (err) {
    locationDenied.value = err.reason === 'denied';
    // fallback 不设置 userLocation，地图用烟台中心
  } finally {
    isLocating.value = false;
  }
}

function onMarkerClick(spot) {
  selectedSpot.value = spot;
}

function closeDrawer() {
  selectedSpot.value = null;
}

function findNearest() {
  if (isLocating.value) return; // prevent double tap during in-flight
  if (!userLocation.value) {
    tryLocate()
      .then(() => {
        if (userLocation.value) findNearest();
      })
      .catch(() => {
        // tryLocate already handles its own errors; this is defensive
      });
    return;
  }
  const nearest = findNearestSpot(userLocation.value.lat, userLocation.value.lng, spots);
  if (nearest) selectedSpot.value = nearest;
}

onMounted(tryLocate);
</script>

<template>
  <view class="page">
    <view class="header">
      <text class="title">烟台赶海地图</text>
    </view>

    <view v-if="outsideYantai" class="banner">
      当前 MVP 仅覆盖烟台，已切换到烟台地图
    </view>

    <view class="map-area">
      <SpotMap
        :spots="spots"
        :user-location="userLocation"
        :selected-spot-id="selectedSpotId"
        @marker-click="onMarkerClick"
      />
      <button
        class="find-btn"
        :disabled="locationDenied || isLocating"
        @click="findNearest"
      >
        {{ locationDenied ? '需要定位权限' : isLocating ? '定位中…' : '找最近' }}
      </button>
    </view>

    <SpotDetailDrawer
      :spot="selectedSpot"
      :user-distance-km="userDistanceToSelected"
      @close="closeDrawer"
    />
  </view>
</template>

<style scoped>
.page {
  position: relative;
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
}
.header {
  padding: 24rpx 32rpx;
  background: #fff;
  z-index: 50;
  box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.06);
}
.title { font-size: 32rpx; font-weight: 600; }
.banner {
  background: #fff8e1;
  color: #8a6d00;
  padding: 12rpx 32rpx;
  font-size: 24rpx;
  z-index: 50;
}
.map-area { flex: 1; position: relative; }
.find-btn {
  position: absolute;
  right: 32rpx;
  bottom: 64rpx;
  padding: 20rpx 32rpx;
  background: #1a73e8;
  color: #fff;
  border: none;
  border-radius: 999rpx;
  box-shadow: 0 4rpx 16rpx rgba(26,115,232,0.4);
  font-size: 28rpx;
  z-index: 60;
}
.find-btn[disabled] {
  background: #aaa;
  box-shadow: none;
}
</style>
