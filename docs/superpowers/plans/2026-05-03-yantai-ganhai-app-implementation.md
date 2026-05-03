# 烟台赶海地图 — 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现一个用 uni-app + Vue 3 编写的 H5 网页（未来可编译微信小程序），用户可在地图上看到烟台沿海的赶海点、查看每个点的海货种类与照片、并基于潮汐数据获取最佳赶海时间。

**Architecture:** 纯前端无后端架构。所有数据来自打包进产物的静态 JSON（赶海点、潮汐、海货分类）。单页全屏地图为主，点击 marker 弹出底部抽屉显示详情。共用代码（utils + composables）用 uni-app `#ifdef` 条件编译适配 H5 与小程序。

**Tech Stack:** uni-app 3.x + Vue 3 + Vite + 高德地图 JS API 2.0 + Vitest（单测） + Vercel（部署）。

**Spec reference:** `docs/superpowers/specs/2026-05-03-yantai-ganhai-app-design.md`

---

## File Structure

整体结构在 spec 第 7 章已定义。每个文件的职责：

| 路径 | 职责 |
|---|---|
| `src/utils/distance.js` | 纯函数：Haversine 球面距离 |
| `src/utils/tide-windows.js` | 纯函数：从潮汐事件计算最佳赶海时间窗口 |
| `src/utils/coord.js` | 纯函数：WGS84 ↔ GCJ-02 坐标转换 |
| `src/composables/useLocation.js` | 定位（H5/小程序双适配） |
| `src/composables/useTide.js` | 加载潮汐 JSON + 计算今日窗口 |
| `src/composables/useNearestSpot.js` | 在 spots 列表里找最近点 |
| `src/composables/useMap.js` | 加载高德 SDK 并初始化地图实例 |
| `src/components/SeafoodTags.vue` | 海货 emoji 标签组（无逻辑） |
| `src/components/PhotoGallery.vue` | 照片轮播（无逻辑） |
| `src/components/TideChart.vue` | 用 SVG 手绘的潮汐曲线 |
| `src/components/SpotDetailDrawer.vue` | 底部抽屉（聚合上面 3 个组件 + 潮汐窗口显示） |
| `src/components/SpotMap.vue` | 高德地图 + marker 渲染 |
| `src/pages/index/index.vue` | 主页（拼装 SpotMap + Drawer + 「找最近」按钮） |
| `src/data/seafoods.json` | 12 类海货元数据 |
| `src/data/spots.json` | 烟台赶海点列表（MVP 用 3 个 sample 数据起步） |
| `src/data/tides/yantai.json` | 烟台港潮汐（MVP 用 7 天 sample 数据起步） |

**测试覆盖优先级：utils 100%，composables 关键路径，组件/页面手动验收。**

---

## Task 1: 项目初始化

**Files:**
- Create: `package.json`, `vite.config.js`, `.gitignore`, `README.md`, `.env.example`
- Create: `src/main.js`, `src/App.vue`, `src/manifest.json`, `src/pages.json`
- Create: `src/pages/index/index.vue`（占位）
- Create: `vitest.config.js`

- [ ] **Step 1: 初始化 git 仓库**

```bash
cd /Users/bytedance/Documents/code/temp/sea
git init
```

- [ ] **Step 2: 创建 package.json**

写入 `package.json`：

```json
{
  "name": "yantai-ganhai",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev:h5": "uni -p h5",
    "build:h5": "uni build -p h5",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@dcloudio/uni-app": "3.0.0-4060920250903001",
    "@dcloudio/uni-app-plus": "3.0.0-4060920250903001",
    "@dcloudio/uni-components": "3.0.0-4060920250903001",
    "@dcloudio/uni-h5": "3.0.0-4060920250903001",
    "@dcloudio/uni-mp-weixin": "3.0.0-4060920250903001",
    "vue": "^3.4.21"
  },
  "devDependencies": {
    "@dcloudio/uni-cli-shared": "3.0.0-4060920250903001",
    "@dcloudio/vite-plugin-uni": "3.0.0-4060920250903001",
    "@vue/test-utils": "^2.4.0",
    "happy-dom": "^15.0.0",
    "vite": "^5.2.8",
    "vitest": "^1.6.0"
  }
}
```

- [ ] **Step 3: 创建 vite.config.js**

写入 `vite.config.js`：

```js
import { defineConfig } from 'vite';
import uni from '@dcloudio/vite-plugin-uni';

export default defineConfig({
  plugins: [uni()],
  resolve: {
    alias: { '@': '/src' }
  }
});
```

- [ ] **Step 4: 创建 vitest.config.js**

写入 `vitest.config.js`（与 vite.config 分离，避免 uni 插件干扰单测）：

```js
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'happy-dom',
    globals: true,
    include: ['tests/**/*.test.js']
  },
  resolve: {
    alias: { '@': '/src' }
  }
});
```

- [ ] **Step 5: 创建 src/manifest.json（uni-app 应用清单）**

```json
{
  "name": "烟台赶海地图",
  "appid": "",
  "description": "帮你找到烟台最适合赶海的地方",
  "versionName": "0.1.0",
  "versionCode": "100",
  "h5": {
    "title": "烟台赶海地图",
    "router": { "mode": "hash" }
  },
  "mp-weixin": {
    "appid": "",
    "setting": { "urlCheck": false }
  },
  "vueVersion": "3"
}
```

- [ ] **Step 6: 创建 src/pages.json**

```json
{
  "pages": [
    {
      "path": "pages/index/index",
      "style": {
        "navigationBarTitleText": "烟台赶海地图",
        "navigationStyle": "custom"
      }
    }
  ],
  "globalStyle": {
    "navigationBarTextStyle": "black",
    "navigationBarBackgroundColor": "#ffffff"
  }
}
```

- [ ] **Step 7: 创建 src/main.js**

```js
import { createSSRApp } from 'vue';
import App from './App.vue';

export function createApp() {
  return { app: createSSRApp(App) };
}
```

- [ ] **Step 8: 创建 src/App.vue（最小骨架）**

```vue
<script setup></script>
<template></template>
<style>
  /* 全局样式 */
  page { height: 100%; }
</style>
```

- [ ] **Step 9: 创建 src/pages/index/index.vue 占位**

```vue
<script setup></script>
<template>
  <view class="page">Hello 烟台赶海</view>
</template>
<style scoped>
.page { padding: 40rpx; }
</style>
```

- [ ] **Step 10: 创建 .gitignore**

```
node_modules/
dist/
.DS_Store
*.log
.env
.env.local
unpackage/
```

- [ ] **Step 11: 创建 .env.example**

```
# 高德地图 Web JS API key（在高德开放平台 https://lbs.amap.com 申请）
VITE_AMAP_KEY=your_amap_web_js_key_here
```

- [ ] **Step 12: 安装依赖并验证启动**

```bash
npm install
npm run dev:h5
```

Expected: dev server 启动，浏览器访问能看到 "Hello 烟台赶海"。验证后 `Ctrl+C` 停掉。

- [ ] **Step 13: 提交**

```bash
git add .
git commit -m "chore: scaffold uni-app + vue3 + vitest project"
```

---

## Task 2: 静态数据 — 海货分类

**Files:**
- Create: `src/data/seafoods.json`

- [ ] **Step 1: 写入 seafoods.json**

```json
[
  { "id": "clam",       "name": "蛤蜊",   "icon": "🦪", "season": [4,5,6,7,8,9,10] },
  { "id": "snail",      "name": "海螺",   "icon": "🐚", "season": [3,4,5,6,7,8,9,10,11] },
  { "id": "crab",       "name": "螃蟹",   "icon": "🦀", "season": [5,6,7,8,9,10] },
  { "id": "oyster",     "name": "生蚝",   "icon": "🦪", "season": [10,11,12,1,2,3] },
  { "id": "starfish",   "name": "海星",   "icon": "⭐", "season": [3,4,5,6,7,8,9,10,11] },
  { "id": "urchin",     "name": "海胆",   "icon": "🌰", "season": [4,5,6,7,8,9] },
  { "id": "octopus",    "name": "八爪鱼", "icon": "🐙", "season": [5,6,7,8,9,10] },
  { "id": "mantis",     "name": "皮皮虾", "icon": "🦐", "season": [4,5,6,9,10] },
  { "id": "tigerfish",  "name": "虾虎",   "icon": "🐟", "season": [3,4,5,6,7,8,9,10,11] },
  { "id": "anemone",    "name": "海葵",   "icon": "🌸", "season": [4,5,6,7,8,9,10] },
  { "id": "seaweed",    "name": "海菜",   "icon": "🌿", "season": [3,4,5,11,12,1,2] },
  { "id": "abalone",    "name": "鲍鱼",   "icon": "🐚", "season": [6,7,8,9,10] }
]
```

- [ ] **Step 2: 提交**

```bash
git add src/data/seafoods.json
git commit -m "feat(data): add 12 seafood categories"
```

---

## Task 3: 静态数据 — Sample 赶海点 + 潮汐

> 真实数据由运营调研后补全（spec 第 11 节）。MVP 实施阶段先用 3 个真实坐标的烟台点位 + 7 天 sample 潮汐验证全链路。

**Files:**
- Create: `src/data/spots.json`
- Create: `src/data/tides/yantai.json`

- [ ] **Step 1: 写入 src/data/spots.json（3 个 sample 点）**

```json
[
  {
    "id": "yangmadao-east",
    "name": "养马岛东海岸",
    "district": "牟平区",
    "lng": 121.567,
    "lat": 37.469,
    "tideStation": "yantai",
    "difficulty": "easy",
    "description": "礁石海岸，退潮后大片潮间带，适合新手",
    "seafoods": ["clam", "snail", "oyster", "crab", "starfish"],
    "photos": [],
    "tips": "穿防滑鞋，注意涨潮信号"
  },
  {
    "id": "jinshatan",
    "name": "金沙滩",
    "district": "开发区",
    "lng": 121.220,
    "lat": 37.498,
    "tideStation": "yantai",
    "difficulty": "easy",
    "description": "细沙海滩，适合捡贝壳和挖蛤蜊",
    "seafoods": ["clam", "mantis", "tigerfish"],
    "photos": [],
    "tips": "海滩开阔，注意防晒"
  },
  {
    "id": "penglai-pavilion",
    "name": "蓬莱阁海岸",
    "district": "蓬莱区",
    "lng": 120.756,
    "lat": 37.815,
    "tideStation": "penglai",
    "difficulty": "medium",
    "description": "礁石较多，海螺与生蚝丰富",
    "seafoods": ["snail", "oyster", "crab", "octopus"],
    "photos": [],
    "tips": "礁石湿滑，建议带手套"
  }
]
```

- [ ] **Step 2: 写入 src/data/tides/yantai.json（7 天 sample，用今天往后）**

```json
{
  "yantai": {
    "name": "烟台港",
    "data": {
      "2026-05-03": [
        { "time": "04:12", "type": "high", "height": 2.8 },
        { "time": "10:35", "type": "low",  "height": 0.4 },
        { "time": "16:48", "type": "high", "height": 2.6 },
        { "time": "22:51", "type": "low",  "height": 0.6 }
      ],
      "2026-05-04": [
        { "time": "05:01", "type": "high", "height": 2.9 },
        { "time": "11:22", "type": "low",  "height": 0.3 },
        { "time": "17:35", "type": "high", "height": 2.7 },
        { "time": "23:40", "type": "low",  "height": 0.5 }
      ],
      "2026-05-05": [
        { "time": "05:50", "type": "high", "height": 3.0 },
        { "time": "12:09", "type": "low",  "height": 0.3 },
        { "time": "18:22", "type": "high", "height": 2.8 }
      ],
      "2026-05-06": [
        { "time": "00:29", "type": "low",  "height": 0.4 },
        { "time": "06:39", "type": "high", "height": 3.0 },
        { "time": "12:56", "type": "low",  "height": 0.3 },
        { "time": "19:09", "type": "high", "height": 2.8 }
      ],
      "2026-05-07": [
        { "time": "01:18", "type": "low",  "height": 0.4 },
        { "time": "07:28", "type": "high", "height": 2.9 },
        { "time": "13:43", "type": "low",  "height": 0.4 },
        { "time": "19:56", "type": "high", "height": 2.7 }
      ],
      "2026-05-08": [
        { "time": "02:07", "type": "low",  "height": 0.5 },
        { "time": "08:17", "type": "high", "height": 2.7 },
        { "time": "14:30", "type": "low",  "height": 0.5 },
        { "time": "20:43", "type": "high", "height": 2.5 }
      ],
      "2026-05-09": [
        { "time": "02:56", "type": "low",  "height": 0.6 },
        { "time": "09:06", "type": "high", "height": 2.5 },
        { "time": "15:17", "type": "low",  "height": 0.6 },
        { "time": "21:30", "type": "high", "height": 2.3 }
      ]
    }
  }
}
```

- [ ] **Step 3: 提交**

```bash
git add src/data/spots.json src/data/tides/
git commit -m "feat(data): add sample yantai spots and tide data"
```

> 注：`penglai` / `longkou` / `weihai-west` 站点的 JSON 在运营准备真实数据时补充；MVP 阶段「蓬莱阁」临时复用 yantai 站，但 spec 多对一关系不变。**在补真实数据前，UI 上对找不到 tideStation 数据的点位需要 graceful fallback**（在 Task 7 useTide 实现）。

---

## Task 4: utils/distance.js — Haversine（TDD）

**Files:**
- Create: `src/utils/distance.js`
- Test: `tests/utils/distance.test.js`

- [ ] **Step 1: 写失败测试**

`tests/utils/distance.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { haversineKm } from '@/utils/distance.js';

describe('haversineKm', () => {
  it('returns 0 for the same point', () => {
    expect(haversineKm(37.5, 121.4, 37.5, 121.4)).toBe(0);
  });

  it('computes ~111km for 1 degree of latitude', () => {
    const d = haversineKm(37.0, 121.0, 38.0, 121.0);
    expect(d).toBeGreaterThan(110);
    expect(d).toBeLessThan(112);
  });

  it('computes distance between yantai and penglai (~57km)', () => {
    // 烟台港 ~ (121.39, 37.54), 蓬莱阁 ~ (120.76, 37.82)
    const d = haversineKm(37.54, 121.39, 37.82, 120.76);
    expect(d).toBeGreaterThan(50);
    expect(d).toBeLessThan(70);
  });

  it('is symmetric', () => {
    const a = haversineKm(37.5, 121.4, 38.0, 122.0);
    const b = haversineKm(38.0, 122.0, 37.5, 121.4);
    expect(a).toBeCloseTo(b, 6);
  });
});
```

- [ ] **Step 2: 跑测试，应失败**

```bash
npm test
```

Expected: FAIL，"Cannot find module '@/utils/distance.js'"

- [ ] **Step 3: 实现**

`src/utils/distance.js`:

```js
const EARTH_RADIUS_KM = 6371;

const toRad = (deg) => (deg * Math.PI) / 180;

export function haversineKm(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}
```

- [ ] **Step 4: 跑测试，应通过**

```bash
npm test
```

Expected: PASS（4 tests）。

- [ ] **Step 5: 提交**

```bash
git add src/utils/distance.js tests/utils/distance.test.js
git commit -m "feat(utils): add haversine distance with tests"
```

---

## Task 5: utils/tide-windows.js — 最佳赶海窗口（TDD）

**赶海规则**：每次低潮 → 退潮前 1.5 小时 ~ 退潮后 0.5 小时为最佳窗口。

**Files:**
- Create: `src/utils/tide-windows.js`
- Test: `tests/utils/tide-windows.test.js`

- [ ] **Step 1: 写失败测试**

`tests/utils/tide-windows.test.js`:

```js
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
```

- [ ] **Step 2: 跑测试，应失败**

```bash
npm test tide-windows
```

Expected: FAIL.

- [ ] **Step 3: 实现**

`src/utils/tide-windows.js`:

```js
const WINDOW_BEFORE_MIN = 90;
const WINDOW_AFTER_MIN = 30;

// 把 "HH:MM" + "YYYY-MM-DD" 解析为本地（+08:00）时间的 Date 对象。
// 烟台位于 UTC+8，潮汐表给的是本地时间。我们显式构造 ISO 字符串带 +08:00 偏移。
function parseLocalDateTime(dateStr, timeStr) {
  return new Date(`${dateStr}T${timeStr}:00+08:00`);
}

function addMinutes(date, mins) {
  return new Date(date.getTime() + mins * 60_000);
}

export function computeTideWindows(tides, dateStr) {
  return tides
    .filter((t) => t.type === 'low')
    .map((low) => {
      const lowAt = parseLocalDateTime(dateStr, low.time);
      return {
        start: addMinutes(lowAt, -WINDOW_BEFORE_MIN),
        end: addMinutes(lowAt, WINDOW_AFTER_MIN),
        lowTime: low.time,
        height: low.height
      };
    });
}

export function classifyWindow(window, now = new Date()) {
  if (now < window.start) return 'upcoming';
  if (now > window.end) return 'past';
  return 'active';
}
```

- [ ] **Step 4: 跑测试，应通过**

```bash
npm test
```

Expected: PASS（7 tests across distance + tide-windows）。

- [ ] **Step 5: 提交**

```bash
git add src/utils/tide-windows.js tests/utils/tide-windows.test.js
git commit -m "feat(utils): compute tide windows with classification"
```

---

## Task 6: utils/coord.js — WGS84 ↔ GCJ-02（TDD）

> 浏览器 `navigator.geolocation` 返回 WGS84，高德地图国内用 GCJ-02。两者在国内有 50-500m 偏移。这个工具留作"用户位置在地图上不偏移"的兜底，即使高德 SDK 已自带转换函数（`AMap.convertFrom`），有自己的纯函数版本对单测和未来小程序更省心。

**Files:**
- Create: `src/utils/coord.js`
- Test: `tests/utils/coord.test.js`

- [ ] **Step 1: 写失败测试**

`tests/utils/coord.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { wgs84ToGcj02, isOutOfChina } from '@/utils/coord.js';

describe('wgs84ToGcj02', () => {
  it('converts a Beijing WGS84 point to GCJ-02 with sub-km offset', () => {
    // 天安门 WGS84 ~ (116.391, 39.907)
    const [lng, lat] = wgs84ToGcj02(116.391, 39.907);
    expect(lng).not.toBe(116.391);
    expect(lat).not.toBe(39.907);
    expect(Math.abs(lng - 116.391)).toBeLessThan(0.01);
    expect(Math.abs(lat - 39.907)).toBeLessThan(0.01);
  });

  it('returns input unchanged for points outside china', () => {
    // 东京 ~ (139.69, 35.69)
    const [lng, lat] = wgs84ToGcj02(139.69, 35.69);
    expect(lng).toBe(139.69);
    expect(lat).toBe(35.69);
  });
});

describe('isOutOfChina', () => {
  it('returns false for Beijing', () => {
    expect(isOutOfChina(116.391, 39.907)).toBe(false);
  });
  it('returns true for Tokyo', () => {
    expect(isOutOfChina(139.69, 35.69)).toBe(true);
  });
});
```

- [ ] **Step 2: 跑测试，应失败**

```bash
npm test coord
```

Expected: FAIL.

- [ ] **Step 3: 实现**

`src/utils/coord.js`：使用国内通行的 GCJ-02 转换公式。

```js
const PI = Math.PI;
const A = 6378245.0;       // 椭球长半轴
const EE = 0.00669342162296594323;

export function isOutOfChina(lng, lat) {
  return lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271;
}

function transformLat(x, y) {
  let ret = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
  ret += ((20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2) / 3;
  ret += ((20 * Math.sin(y * PI) + 40 * Math.sin((y / 3) * PI)) * 2) / 3;
  ret += ((160 * Math.sin((y / 12) * PI) + 320 * Math.sin((y * PI) / 30)) * 2) / 3;
  return ret;
}

function transformLng(x, y) {
  let ret = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
  ret += ((20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2) / 3;
  ret += ((20 * Math.sin(x * PI) + 40 * Math.sin((x / 3) * PI)) * 2) / 3;
  ret += ((150 * Math.sin((x / 12) * PI) + 300 * Math.sin((x / 30) * PI)) * 2) / 3;
  return ret;
}

export function wgs84ToGcj02(lng, lat) {
  if (isOutOfChina(lng, lat)) return [lng, lat];
  let dLat = transformLat(lng - 105.0, lat - 35.0);
  let dLng = transformLng(lng - 105.0, lat - 35.0);
  const radLat = (lat / 180) * PI;
  let magic = Math.sin(radLat);
  magic = 1 - EE * magic * magic;
  const sqrtMagic = Math.sqrt(magic);
  dLat = (dLat * 180) / (((A * (1 - EE)) / (magic * sqrtMagic)) * PI);
  dLng = (dLng * 180) / ((A / sqrtMagic) * Math.cos(radLat) * PI);
  return [lng + dLng, lat + dLat];
}
```

- [ ] **Step 4: 跑测试，应通过**

```bash
npm test
```

Expected: 全部 PASS。

- [ ] **Step 5: 提交**

```bash
git add src/utils/coord.js tests/utils/coord.test.js
git commit -m "feat(utils): add wgs84 to gcj02 coordinate transform"
```

---

## Task 7: composables/useTide.js — 加载潮汐 + 算窗口（TDD）

**Files:**
- Create: `src/composables/useTide.js`
- Test: `tests/composables/useTide.test.js`

- [ ] **Step 1: 写失败测试**

`tests/composables/useTide.test.js`:

```js
import { describe, it, expect, vi } from 'vitest';
import { getTodayTides, getTideWindowsForSpot } from '@/composables/useTide.js';

const mockYantaiTides = {
  yantai: {
    name: '烟台港',
    data: {
      '2026-05-03': [
        { time: '10:35', type: 'low', height: 0.4 }
      ]
    }
  }
};

vi.mock('@/data/tides/yantai.json', () => ({ default: mockYantaiTides }));
vi.mock('@/data/tides/penglai.json', () => ({ default: { penglai: { name: '蓬莱', data: {} } } }));
vi.mock('@/data/tides/longkou.json', () => ({ default: { longkou: { name: '龙口', data: {} } } }));
vi.mock('@/data/tides/weihai-west.json', () => ({ default: { 'weihai-west': { name: '威海西', data: {} } } }));

describe('getTodayTides', () => {
  it('returns tides for given station and date', () => {
    const tides = getTodayTides('yantai', '2026-05-03');
    expect(tides).toHaveLength(1);
    expect(tides[0].time).toBe('10:35');
  });

  it('returns empty array for unknown date', () => {
    expect(getTodayTides('yantai', '2099-01-01')).toEqual([]);
  });

  it('returns empty array for unknown station (graceful)', () => {
    expect(getTodayTides('nonexistent', '2026-05-03')).toEqual([]);
  });
});

describe('getTideWindowsForSpot', () => {
  it('builds windows from spot.tideStation and current date', () => {
    const spot = { id: 'x', tideStation: 'yantai' };
    const windows = getTideWindowsForSpot(spot, '2026-05-03');
    expect(windows).toHaveLength(1);
    expect(windows[0].lowTime).toBe('10:35');
  });

  it('returns empty when station has no data for date', () => {
    const spot = { id: 'x', tideStation: 'penglai' };
    expect(getTideWindowsForSpot(spot, '2026-05-03')).toEqual([]);
  });
});
```

- [ ] **Step 2: 跑测试，应失败**

```bash
npm test useTide
```

Expected: FAIL.

- [ ] **Step 3: 实现**

`src/composables/useTide.js`:

```js
import yantai from '@/data/tides/yantai.json';
import penglai from '@/data/tides/penglai.json';
import longkou from '@/data/tides/longkou.json';
import weihaiWest from '@/data/tides/weihai-west.json';
import { computeTideWindows } from '@/utils/tide-windows.js';

const STATIONS = {
  ...yantai,
  ...penglai,
  ...longkou,
  ...weihaiWest
};

export function getTodayTides(stationId, dateStr) {
  const station = STATIONS[stationId];
  if (!station) return [];
  return station.data[dateStr] || [];
}

export function getTideWindowsForSpot(spot, dateStr) {
  const tides = getTodayTides(spot.tideStation, dateStr);
  return computeTideWindows(tides, dateStr);
}

export function todayDateStr(now = new Date()) {
  // 烟台时区 +08:00
  const local = new Date(now.getTime() + 8 * 3600_000);
  return local.toISOString().slice(0, 10);
}
```

- [ ] **Step 4: 创建占位 JSON 让其他站点不报错**

`src/data/tides/penglai.json`:

```json
{ "penglai": { "name": "蓬莱", "data": {} } }
```

`src/data/tides/longkou.json`:

```json
{ "longkou": { "name": "龙口", "data": {} } }
```

`src/data/tides/weihai-west.json`:

```json
{ "weihai-west": { "name": "威海西", "data": {} } }
```

- [ ] **Step 5: 跑测试，应通过**

```bash
npm test
```

Expected: PASS.

- [ ] **Step 6: 提交**

```bash
git add src/composables/useTide.js src/data/tides/ tests/composables/useTide.test.js
git commit -m "feat(composables): useTide loads tides and computes windows"
```

---

## Task 8: composables/useNearestSpot.js（TDD）

**Files:**
- Create: `src/composables/useNearestSpot.js`
- Test: `tests/composables/useNearestSpot.test.js`

- [ ] **Step 1: 写失败测试**

`tests/composables/useNearestSpot.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { findNearestSpot, sortSpotsByDistance } from '@/composables/useNearestSpot.js';

const spots = [
  { id: 'a', lat: 37.5, lng: 121.4 },  // ~ 烟台市中心
  { id: 'b', lat: 37.8, lng: 120.7 },  // ~ 蓬莱
  { id: 'c', lat: 37.6, lng: 121.0 }   // 中间
];

describe('findNearestSpot', () => {
  it('returns the closest spot to user location', () => {
    // 用户在烟台市中心附近
    const nearest = findNearestSpot(37.51, 121.41, spots);
    expect(nearest.id).toBe('a');
    expect(nearest.distKm).toBeGreaterThan(0);
    expect(nearest.distKm).toBeLessThan(5);
  });

  it('returns null for empty list', () => {
    expect(findNearestSpot(37.5, 121.4, [])).toBeNull();
  });
});

describe('sortSpotsByDistance', () => {
  it('returns spots sorted ascending by distance, with distKm attached', () => {
    const sorted = sortSpotsByDistance(37.51, 121.41, spots);
    expect(sorted[0].id).toBe('a');
    expect(sorted[1].id).toBe('c');
    expect(sorted[2].id).toBe('b');
    sorted.forEach((s) => expect(typeof s.distKm).toBe('number'));
  });
});
```

- [ ] **Step 2: 跑测试，应失败**

```bash
npm test useNearestSpot
```

Expected: FAIL.

- [ ] **Step 3: 实现**

`src/composables/useNearestSpot.js`:

```js
import { haversineKm } from '@/utils/distance.js';

export function sortSpotsByDistance(userLat, userLng, spots) {
  return spots
    .map((s) => ({ ...s, distKm: haversineKm(userLat, userLng, s.lat, s.lng) }))
    .sort((a, b) => a.distKm - b.distKm);
}

export function findNearestSpot(userLat, userLng, spots) {
  if (!spots || spots.length === 0) return null;
  return sortSpotsByDistance(userLat, userLng, spots)[0];
}
```

- [ ] **Step 4: 跑测试，应通过**

```bash
npm test
```

Expected: PASS.

- [ ] **Step 5: 提交**

```bash
git add src/composables/useNearestSpot.js tests/composables/useNearestSpot.test.js
git commit -m "feat(composables): useNearestSpot for finding closest spot"
```

---

## Task 9: composables/useLocation.js — 跨端定位

> H5 用 `navigator.geolocation`（返回 WGS84），小程序用 `uni.getLocation({ type: 'gcj02' })`（高德兼容）。统一抽象后由调用方拿到 `{ lng, lat, source }`，H5 端调用方负责转 GCJ-02 再交给地图。

**Files:**
- Create: `src/composables/useLocation.js`
- Test: `tests/composables/useLocation.test.js`（仅测 H5 路径）

- [ ] **Step 1: 写失败测试**

`tests/composables/useLocation.test.js`:

```js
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
```

- [ ] **Step 2: 跑测试，应失败**

```bash
npm test useLocation
```

Expected: FAIL.

- [ ] **Step 3: 实现**

`src/composables/useLocation.js`:

```js
export const YANTAI_FALLBACK = { lng: 121.3914, lat: 37.5394 };

const TIMEOUT_MS = 5000;

export function getCurrentLocation() {
  // #ifdef MP-WEIXIN
  return new Promise((resolve, reject) => {
    uni.getLocation({
      type: 'gcj02',
      success: (res) => resolve({ lat: res.latitude, lng: res.longitude, source: 'gcj02' }),
      fail: (err) => reject({ reason: err.errMsg?.includes('deny') ? 'denied' : 'fail', raw: err })
    });
  });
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
```

> 注：vitest 跑 H5 路径。`#ifdef` 是 uni-app 编译时指令，在原生 ES 模块解析里只是注释，所以测试时只看 H5 块的行为。

- [ ] **Step 4: 跑测试，应通过**

```bash
npm test
```

Expected: PASS.

- [ ] **Step 5: 提交**

```bash
git add src/composables/useLocation.js tests/composables/useLocation.test.js
git commit -m "feat(composables): useLocation cross-platform with fallback constant"
```

---

## Task 10: composables/useMap.js — 高德 SDK 加载器（H5）

> 这个 composable 负责异步加载高德 Web JS API（H5），返回 `AMap` 全局对象。小程序端会改成完全不同的实现，不在 MVP 范围内（用 `#ifdef`）。

**Files:**
- Create: `src/composables/useMap.js`

- [ ] **Step 1: 实现 SDK loader**

`src/composables/useMap.js`:

```js
let loadPromise = null;

const AMAP_VERSION = '2.0';
const AMAP_PLUGINS = ['AMap.Geolocation', 'AMap.Marker'];

export function loadAMap(key = import.meta.env.VITE_AMAP_KEY) {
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

  // #ifdef MP-WEIXIN
  // 小程序使用原生 <map> 组件，无需加载 SDK
  return Promise.resolve(null);
  // #endif
}

export function clearAMapCache() {
  loadPromise = null;
}
```

- [ ] **Step 2: 提交**

```bash
git add src/composables/useMap.js
git commit -m "feat(composables): useMap async loader for amap web sdk"
```

> 这个不写测试：测试需要 mock `<script>` 注入和 `window.AMap`，价值不高。靠手动验收（Task 14 + 16）覆盖。

---

## Task 11: 组件 SeafoodTags.vue

**Files:**
- Create: `src/components/SeafoodTags.vue`

- [ ] **Step 1: 实现**

`src/components/SeafoodTags.vue`:

```vue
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
```

- [ ] **Step 2: 提交**

```bash
git add src/components/SeafoodTags.vue
git commit -m "feat(ui): SeafoodTags component"
```

---

## Task 12: 组件 PhotoGallery.vue

**Files:**
- Create: `src/components/PhotoGallery.vue`

- [ ] **Step 1: 实现（用 uni-app 的 swiper 组件）**

`src/components/PhotoGallery.vue`:

```vue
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
```

- [ ] **Step 2: 提交**

```bash
git add src/components/PhotoGallery.vue
git commit -m "feat(ui): PhotoGallery swiper component"
```

---

## Task 13: 组件 TideChart.vue — SVG 潮汐曲线

> 用纯 SVG 画一条今日潮汐曲线，标出当前时间。不依赖图表库（避免引入大型依赖）。

**Files:**
- Create: `src/components/TideChart.vue`

- [ ] **Step 1: 实现**

`src/components/TideChart.vue`:

```vue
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
      <!-- tide point labels -->
      <g v-for="(t, i) in tides" :key="i">
        <text
          :x="PADDING + ((W - 2 * PADDING) * (parseInt(t.time) * 60 + parseInt(t.time.split(':')[1])) / (24 * 60))"
          :y="H - 4"
          font-size="10"
          text-anchor="middle"
          fill="#666"
        >{{ t.time }}</text>
      </g>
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
```

- [ ] **Step 2: 提交**

```bash
git add src/components/TideChart.vue
git commit -m "feat(ui): TideChart svg curve with now marker"
```

---

## Task 14: 组件 SpotDetailDrawer.vue

**Files:**
- Create: `src/components/SpotDetailDrawer.vue`

- [ ] **Step 1: 实现**

`src/components/SpotDetailDrawer.vue`:

```vue
<script setup>
import { computed } from 'vue';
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

const now = new Date();
const activeOrUpcoming = computed(() => {
  return windows.value
    .map((w) => ({ ...w, status: classifyWindow(w, now) }))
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
```

- [ ] **Step 2: 提交**

```bash
git add src/components/SpotDetailDrawer.vue
git commit -m "feat(ui): SpotDetailDrawer composing tags/gallery/chart"
```

---

## Task 15: 组件 SpotMap.vue — 高德地图核心

**Files:**
- Create: `src/components/SpotMap.vue`

- [ ] **Step 1: 实现（H5 路径，使用高德 Web JS）**

`src/components/SpotMap.vue`:

```vue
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

const mapEl = ref(null);
const errorMsg = ref('');
let mapInstance = null;
let userMarker = null;
const spotMarkers = new Map();

// 烟台中心兜底
const YANTAI_CENTER = [121.3914, 37.5394];

async function initMap() {
  try {
    const AMap = await loadAMap();
    mapInstance = new AMap.Map(mapEl.value, {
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
    <view v-else ref="mapEl" class="map" />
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
```

- [ ] **Step 2: 提交**

```bash
git add src/components/SpotMap.vue
git commit -m "feat(ui): SpotMap with amap markers and user dot"
```

---

## Task 16: 主页 pages/index/index.vue — 编排所有逻辑

**Files:**
- Modify: `src/pages/index/index.vue`

- [ ] **Step 1: 替换占位实现**

`src/pages/index/index.vue`:

```vue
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
  }
}

function onMarkerClick(spot) {
  selectedSpot.value = spot;
}

function closeDrawer() {
  selectedSpot.value = null;
}

function findNearest() {
  if (!userLocation.value) {
    tryLocate().then(() => {
      if (userLocation.value) findNearest();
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
        :disabled="locationDenied"
        @click="findNearest"
      >
        {{ locationDenied ? '需要定位权限' : '找最近' }}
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
```

- [ ] **Step 2: 验证 .env.local 已配置高德 key**

`.env.local` 已由项目所有者预先配置好（包含 `VITE_AMAP_KEY=...`）。**不要执行 `cp .env.example .env.local`，会覆盖现有 key。**

```bash
test -f .env.local && grep -q '^VITE_AMAP_KEY=' .env.local && echo "OK: key configured" || echo "MISSING: ask user for key"
```

Expected output: `OK: key configured`

如果输出 MISSING，停下来问用户。

- [ ] **Step 3: 启动 dev server，跑手动验收清单**

```bash
npm run dev:h5
```

打开浏览器访问 dev server 地址，验证：
- [ ] 进入页面自动请求定位
- [ ] 同意定位 → 用户蓝点和 3 个 marker 都在视野内
- [ ] 拒绝定位 → 地图中心是烟台，「找最近」按钮变灰
- [ ] 点击任一 marker → 弹出抽屉，显示海货标签、潮汐、最佳时间窗口
- [ ] 点击「找最近」（已授权时）→ 地图飞到最近点，自动展开抽屉
- [ ] 关闭抽屉（×）→ 地图回到正常状态

- [ ] **Step 4: 提交**

```bash
git add src/pages/index/index.vue .env.example
git commit -m "feat(page): main map + drawer + find-nearest flow"
```

---

## Task 17: 部署 — Vercel + GitHub Actions

**Files:**
- Create: `vercel.json`
- Create: `.github/workflows/deploy.yml`
- Modify: `README.md`

- [ ] **Step 1: 创建 vercel.json**

```json
{
  "buildCommand": "npm run build:h5",
  "outputDirectory": "dist/build/h5",
  "framework": null
}
```

- [ ] **Step 2: 创建 README.md**

```markdown
# 烟台赶海地图

帮你在山东烟台沿海找到最适合赶海的地方。

## 开发

\```bash
npm install
cp .env.example .env.local   # 填入高德 Web JS API key
npm run dev:h5
\```

## 测试

\```bash
npm test
\```

## 构建

\```bash
npm run build:h5
\```

输出目录：`dist/build/h5/`

## 部署

推到 main 分支，GitHub Actions 自动构建并部署到 Vercel。

需要在 Vercel 项目设置中配置环境变量 `VITE_AMAP_KEY`，并在高德开放平台后台为该 key 绑定部署域名 Referer 白名单。

## 文档

- 设计文档：`docs/superpowers/specs/2026-05-03-yantai-ganhai-app-design.md`
- 实施计划：`docs/superpowers/plans/2026-05-03-yantai-ganhai-app-implementation.md`

## 手动验收清单

- [ ] 烟台市内打开 → 正确定位、显示所有 marker
- [ ] 拒绝定位权限 → fallback 到烟台中心，「找最近」按钮变灰
- [ ] 点击任一 marker → 弹出抽屉、显示照片和潮汐
- [ ] 「今日最佳赶海时间」窗口与潮汐数据一致
- [ ] 异地打开（如北京） → 提示但不阻塞
```

- [ ] **Step 3: 创建 .github/workflows/deploy.yml**

```yaml
name: Deploy

on:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm test
      - run: npm run build:h5
        env:
          VITE_AMAP_KEY: ${{ secrets.VITE_AMAP_KEY }}
      - uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'
          working-directory: ./
```

- [ ] **Step 4: 提交**

```bash
git add vercel.json README.md .github/
git commit -m "chore: add vercel + github actions deployment"
```

> 部署本身需要在 Vercel 和 GitHub 各自手动配置项目+ secrets，不在这一步的代码任务里。开发者后续手工完成：
> 1. 在 Vercel 创建项目并连接 GitHub 仓库
> 2. 设置 `VITE_AMAP_KEY` 环境变量
> 3. 在 GitHub 仓库 Settings > Secrets 添加 `VITE_AMAP_KEY`、`VERCEL_TOKEN`、`VERCEL_ORG_ID`、`VERCEL_PROJECT_ID`
> 4. 在高德开放平台为 key 绑定 Vercel 域名 Referer

---

## 完成标准（DoD）

实施完毕后须同时满足：

1. `npm test` 全部通过（distance + tide-windows + coord + useTide + useNearestSpot + useLocation 共 ~20 个测试）
2. `npm run dev:h5` 启动后浏览器手动验收清单全部 ✅
3. `npm run build:h5` 构建成功，产物 < 5MB
4. Git 历史清晰，每个 task 至少 1 个独立 commit
5. spec 第 11 节「待运营准备」清单可独立推进，不阻塞代码主线

## 后续工作（不在本计划内）

- 运营补全 spots.json 和 4 个 tide JSON 的真实数据
- 真实赶海点照片采集与上传到 `src/static/spots/`
- 申请高德 Web JS key 并配置 Vercel
- 域名绑定与生产部署
- 微信小程序编译验证（`npm run dev:mp-weixin`）— 这是迁移阶段任务
