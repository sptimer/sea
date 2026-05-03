<script setup>
import { computed } from 'vue';

const props = defineProps({
  tides: { type: Array, required: true },  // [{ time, type, height }]
  now: { type: Date, default: () => new Date() },
  dateStr: { type: String, required: true }
});

const W = 600;
const H = 160;
const PADDING = 24;

function timeToMinutes(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

const points = computed(() => {
  if (props.tides.length < 2) return '';
  const heights = props.tides.map((t) => t.height);
  const minH = Math.min(...heights, 0);
  const maxH = Math.max(...heights, 3);
  const xs = props.tides.map((t) => {
    const min = timeToMinutes(t.time);
    return PADDING + ((W - 2 * PADDING) * min) / (24 * 60);
  });
  const ys = props.tides.map((t) =>
    H - PADDING - ((H - 2 * PADDING) * (t.height - minH)) / (maxH - minH || 1)
  );
  return xs.map((x, i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${ys[i].toFixed(1)}`).join(' ');
});

const nowX = computed(() => {
  const localNow = new Date(props.now.getTime() + 8 * 3600_000);
  const isoDate = localNow.toISOString().slice(0, 10);
  if (isoDate !== props.dateStr) return null;
  const min = localNow.getUTCHours() * 60 + localNow.getUTCMinutes();
  return PADDING + ((W - 2 * PADDING) * min) / (24 * 60);
});

function tideX(tide) {
  return PADDING + ((W - 2 * PADDING) * timeToMinutes(tide.time)) / (24 * 60);
}
</script>

<template>
  <view class="tide-chart">
    <svg :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="none" width="100%" height="160">
      <!-- baseline -->
      <line :x1="PADDING" :y1="H - PADDING" :x2="W - PADDING" :y2="H - PADDING"
            stroke="#ddd" stroke-width="1" />
      <!-- tide curve (linear segments between known events) -->
      <path :d="points" fill="none" stroke="#3a8dde" stroke-width="2" />
      <!-- now marker -->
      <line v-if="nowX !== null" :x1="nowX" :y1="0" :x2="nowX" :y2="H"
            stroke="#ff7f50" stroke-width="1" stroke-dasharray="4 3" />
      <!-- tide point time labels -->
      <text
        v-for="(t, i) in tides"
        :key="i"
        :x="tideX(t)"
        :y="H - 4"
        font-size="10"
        text-anchor="middle"
        fill="#666"
      >{{ t.time }}</text>
    </svg>
    <view class="legend">
      <text v-for="(t, i) in tides" :key="i" class="event">
        {{ t.time }} {{ t.type === 'high' ? '高潮' : '低潮' }} {{ t.height }}m
      </text>
    </view>
  </view>
</template>

<style scoped>
.tide-chart { padding: 16rpx 0; }
.legend {
  margin-top: 8rpx;
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx;
}
.event {
  font-size: 22rpx;
  color: #555;
  padding: 2rpx 10rpx;
  background: #f7f9fb;
  border-radius: 6rpx;
}
</style>
