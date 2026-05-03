<script setup>
const props = defineProps({
  photos: { type: Array, default: () => [] }
});
</script>

<template>
  <view v-if="photos.length === 0" class="empty">暂无照片</view>
  <swiper
    v-else
    class="gallery"
    indicator-dots
    autoplay
    circular
    interval="3500"
  >
    <swiper-item v-for="(p, i) in photos" :key="i">
      <image :src="p.url" mode="aspectFill" class="img" />
      <text v-if="p.caption" class="caption">{{ p.caption }}</text>
    </swiper-item>
  </swiper>
</template>

<style scoped>
.gallery {
  width: 100%;
  height: 360rpx;
  border-radius: 16rpx;
  overflow: hidden;
}
.img { width: 100%; height: 100%; }
.caption {
  position: absolute;
  bottom: 16rpx;
  left: 16rpx;
  padding: 4rpx 12rpx;
  background: rgba(0, 0, 0, 0.5);
  color: #fff;
  border-radius: 8rpx;
  font-size: 24rpx;
}
.empty {
  height: 200rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
  background: #f4f4f4;
  border-radius: 16rpx;
  font-size: 26rpx;
}
</style>
