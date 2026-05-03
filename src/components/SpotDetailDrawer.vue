<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { getTodayTides, getTideWindowsForSpot, todayDateStr } from '@/composables/useTide.js';
import { classifyWindow } from '@/utils/tide-windows.js';
import SeafoodTags from './SeafoodTags.vue';
import PhotoGallery from './PhotoGallery.vue';
import TideChart from './TideChart.vue';

const props = defineProps({
  spot: { type: Object, default: null },
  userDistanceKm: { type: Number, default: null }
});
const emit = defineEmits(['close']);

const dateStr = computed(() => todayDateStr());
const tides = computed(() => (props.spot ? getTodayTides(props.spot.tideStation, dateStr.value) : []));
const windows = computed(() => (props.spot ? getTideWindowsForSpot(props.spot, dateStr.value) : []));

const now = ref(new Date());
let nowTimer = null;
onMounted(() => {
  nowTimer = setInterval(() => { now.value = new Date(); }, 60_000);
});
onUnmounted(() => {
  if (nowTimer) clearInterval(nowTimer);
});

const activeOrUpcoming = computed(() => {
  return windows.value
    .map((w) => ({ ...w, status: classifyWindow(w, now.value) }))
    .find((w) => w.status !== 'past') || null;
});

const fmt = (d) => {
  const local = new Date(d.getTime() + 8 * 3600_000);
  return `${String(local.getUTCHours()).padStart(2, '0')}:${String(local.getUTCMinutes()).padStart(2, '0')}`;
};

const difficultyLabel = (level) => ({ easy: '简单', medium: '中等', hard: '较难' }[level] || level);
</script>

<template>
  <view v-if="spot" class="drawer">
    <view class="header">
      <text class="title">{{ spot.name }}</text>
      <text class="close" @click="emit('close')">×</text>
    </view>

    <view v-if="activeOrUpcoming" class="window-banner" :class="activeOrUpcoming.status">
      <text>📅 今日最佳：{{ fmt(activeOrUpcoming.start) }} - {{ fmt(activeOrUpcoming.end) }}</text>
      <text class="sub">最低潮 {{ activeOrUpcoming.lowTime }}, {{ activeOrUpcoming.height }}m</text>
      <text v-if="activeOrUpcoming.status === 'active'" class="badge">现在正适合</text>
    </view>
    <view v-else class="window-banner past">
      <text>今日赶海窗口已过</text>
    </view>

    <view class="meta">
      <text>⭐ 难度：{{ difficultyLabel(spot.difficulty) }}</text>
      <text v-if="userDistanceKm !== null">📏 距你 {{ userDistanceKm.toFixed(1) }}km</text>
    </view>

    <SeafoodTags :ids="spot.seafoods" />

    <PhotoGallery :photos="spot.photos" />

    <view v-if="spot.description" class="description">💡 {{ spot.description }}</view>
    <view v-if="spot.tips" class="tips">⚠️ {{ spot.tips }}</view>

    <view class="tide-section">
      <text class="section-title">今日潮汐</text>
      <view v-if="tides.length === 0" class="no-tide">该点位暂无潮汐数据</view>
      <TideChart v-else :tides="tides" :date-str="dateStr" />
    </view>
  </view>
</template>

<style scoped>
.drawer {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  max-height: 70vh;
  overflow-y: auto;
  background: #fff;
  border-radius: 24rpx 24rpx 0 0;
  padding: 24rpx 32rpx 48rpx;
  box-shadow: 0 -4rpx 20rpx rgba(0, 0, 0, 0.1);
  z-index: 100;
}
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}
.title { font-size: 36rpx; font-weight: 600; }
.close {
  font-size: 48rpx;
  color: #999;
  padding: 8rpx 16rpx;
  cursor: pointer;
}
.window-banner {
  display: flex;
  flex-direction: column;
  padding: 16rpx 20rpx;
  border-radius: 12rpx;
  margin-bottom: 16rpx;
  font-size: 28rpx;
}
.window-banner.active { background: #e8f7ed; color: #1a7f37; }
.window-banner.upcoming { background: #e6f0ff; color: #1959c4; }
.window-banner.past { background: #f4f4f4; color: #888; }
.window-banner .sub { font-size: 22rpx; opacity: 0.8; margin-top: 4rpx; }
.window-banner .badge {
  margin-top: 6rpx;
  display: inline-block;
  width: fit-content;
  background: #1a7f37;
  color: #fff;
  padding: 2rpx 12rpx;
  border-radius: 8rpx;
  font-size: 22rpx;
}
.meta {
  display: flex;
  gap: 24rpx;
  font-size: 26rpx;
  color: #555;
  margin-bottom: 16rpx;
}
.description, .tips {
  font-size: 26rpx;
  line-height: 1.6;
  color: #444;
  margin-top: 12rpx;
}
.tips { color: #c44; }
.tide-section { margin-top: 20rpx; }
.section-title {
  font-size: 28rpx;
  font-weight: 600;
  display: block;
  margin-bottom: 12rpx;
}
.no-tide { font-size: 26rpx; color: #999; padding: 16rpx 0; }
</style>
