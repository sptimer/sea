<script setup>
import { computed } from 'vue';
import seafoods from '@/data/seafoods.json';

const props = defineProps({
  ids: { type: Array, required: true }
});

const tags = computed(() =>
  props.ids
    .map((id) => seafoods.find((s) => s.id === id))
    .filter(Boolean)
);
</script>

<template>
  <view class="seafood-tags">
    <view v-for="t in tags" :key="t.id" class="tag">
      <text class="icon">{{ t.icon }}</text>
      <text class="name">{{ t.name }}</text>
    </view>
  </view>
</template>

<style scoped>
.seafood-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}
.tag {
  display: inline-flex;
  align-items: center;
  padding: 6rpx 16rpx;
  background: #eaf6ff;
  border-radius: 20rpx;
  font-size: 26rpx;
}
.icon { margin-right: 6rpx; }
.name { color: #226699; }
</style>
