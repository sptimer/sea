# 烟台赶海地图 — 设计文档

- **日期**: 2026-05-03
- **作者**: brainstorm session
- **状态**: 设计待审核
- **范围**: MVP（最小可行产品），仅覆盖山东烟台

---

## 1. 背景与目标

帮助赶海爱好者快速回答三个问题：**离我最近的赶海点在哪里？那里能赶到什么？什么时候去最合适？**

MVP 阶段是 H5 网页，未来要能以最小代价迁移到微信小程序。

**非目标**（MVP 阶段明确不做）：
- 用户上传内容（UGC）、登录注册
- 全国其他城市
- 实时潮汐 API（用静态年度数据兜底）
- 社交、评论、收藏

---

## 2. 关键决策（已对齐）

| 维度 | 决策 |
|---|---|
| 地图服务 | 高德地图（H5 JS API 2.0，未来切小程序 SDK） |
| 潮汐数据 | 静态 JSON，年度数据，覆盖烟台 4 个潮汐站点 |
| 内容来源 | 纯官方预设，无 UGC，无审核 |
| 框架 | uni-app + Vue 3 + Vite |
| 海货分类 | 全 12 类（蛤蜊、海螺、螃蟹、生蚝、海星、海胆、八爪鱼、皮皮虾、虾虎、海葵、海菜、鲍鱼） |
| 页面结构 | 单页地图为主，marker 点击弹底部抽屉 |
| 后端 | 无（纯静态前端） |

---

## 3. 数据模型

三个 JSON 文件构成全部数据源，存放在 `src/data/`，构建时打包进产物。

### 3.1 `spots.json` — 赶海点列表

```jsonc
[
  {
    "id": "yangmadao-east",
    "name": "养马岛东海岸",
    "district": "牟平区",
    "lng": 121.567,
    "lat": 37.469,
    "tideStation": "yantai",          // 关联 tides 的 stationId
    "difficulty": "easy",             // easy / medium / hard
    "description": "礁石海岸，退潮后大片潮间带，适合新手",
    "seafoods": ["clam", "snail", "oyster", "crab", "starfish"],
    "photos": [
      { "url": "/static/spots/yangmadao-1.jpg", "seafood": "clam", "caption": "花蛤密集区" }
    ],
    "tips": "穿防滑鞋，注意涨潮信号"
  }
]
```

**预期规模**：MVP 阶段 10-20 个烟台赶海点。

### 3.2 `tides/<stationId>.json` — 潮汐站点年度数据

```jsonc
{
  "yantai": {
    "name": "烟台港",
    "data": {
      "2026-05-03": [
        { "time": "04:12", "type": "high", "height": 2.8 },
        { "time": "10:35", "type": "low",  "height": 0.4 },
        { "time": "16:48", "type": "high", "height": 2.6 },
        { "time": "22:51", "type": "low",  "height": 0.6 }
      ]
    }
  }
}
```

**4 个潮汐站点**：烟台港 (`yantai`)、龙口 (`longkou`)、蓬莱 (`penglai`)、威海西 (`weihai-west`)。

`tideStation` 是多对一关系：一个潮汐站点服务它附近的多个赶海点。

### 3.3 `seafoods.json` — 海货分类元数据

```jsonc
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

---

## 4. 核心交互

### 4.1 主页（唯一页面）

```
┌─────────────────────────────────────────┐
│  [App 头部]   烟台赶海地图  📍 牟平区    │
├─────────────────────────────────────────┤
│                                         │
│         🗺️  全屏高德地图                 │
│                                         │
│      📍(用户当前位置，蓝点)              │
│      🏖️ 🏖️ 🏖️ (赶海点 marker)          │
│                                         │
│                          ┌─────────┐    │
│                          │ 找最近  │    │
│                          └─────────┘    │
└─────────────────────────────────────────┘
```

### 4.2 点位详情抽屉（点击 marker 弹出）

```
┌─────────────────────────────────────────┐
│  ▼ 养马岛东海岸          [×]            │
│  📅 今日最佳：09:05 - 11:05 (退潮)      │
│     最低潮 10:35, 0.4m                  │
│  ⭐ 难度：简单  📏 距你 8.2km            │
├─────────────────────────────────────────┤
│  🦪 蛤蜊  🐚 海螺  🦀 螃蟹  ⭐ 海星     │
│                                         │
│  [照片轮播]                             │
│                                         │
│  💡 礁石海岸，退潮后大片潮间带…         │
│                                         │
│  [查看完整潮汐表 ↓]                     │
│  ─── 今日潮汐曲线 ───                   │
│  04:12 高潮 2.8m  ▁▂▄▆█▆▄▂▁           │
│  10:35 低潮 0.4m                        │
└─────────────────────────────────────────┘
```

抽屉最大占屏幕高度 70%，可拖拽收起。

### 4.3 三个核心动作

1. **进入即定位**：自动调用定位 API，将用户位置和所有 marker 显示在视野内
2. **点击 marker**：弹出半屏抽屉
3. **「找最近」按钮**：触发定位 → 计算最近点 → 地图飞行 → 自动展开抽屉

---

## 5. 关键算法

### 5.1 找最近赶海点

10-20 个点不需要空间索引，直接遍历计算 Haversine 球面距离。

```js
// pseudocode
function findNearest(userLat, userLng, spots) {
  return spots
    .map(s => ({ ...s, dist: haversine(userLat, userLng, s.lat, s.lng) }))
    .sort((a, b) => a.dist - b.dist)[0];
}
```

### 5.2 今日最佳赶海时间

**赶海规则**：退潮前 1.5 小时 ~ 退潮后 0.5 小时为最佳窗口（潮位最低、滩涂最广，且涨潮前能安全撤离）。

```js
// pseudocode
function tideWindows(todayTides) {
  return todayTides
    .filter(t => t.type === 'low')
    .map(low => ({
      start: subMinutes(low.time, 90),
      end:   addMinutes(low.time, 30),
      label: `退潮赶海窗口（最低潮 ${low.time}, ${low.height}m）`
    }));
}
```

一天通常有 2 次低潮 → 2 个时间窗口。

**显示策略**：
- 已过去的窗口：标灰
- 正在进行的窗口：标绿，显示「现在正合适！」
- 未来的窗口：标蓝
- 抽屉顶部仅显示**最近一个未结束的窗口**，完整列表在折叠区

### 5.3 当前是否能赶海（顶部徽章）

```js
// pseudocode
if (anyWindow contains now)            → 绿色「现在正适合」
else if (nextWindow.start - now ≤ 30m) → 橙色倒计时
else                                    → 显示下一窗口时间
```

---

## 6. 错误与边界处理

| 场景 | 行为 |
|---|---|
| 用户拒绝定位权限 | 地图中心 fallback 到烟台市中心 (121.3914, 37.5394)，「找最近」按钮变灰提示需授权 |
| 定位超时（5s） | 同上 fallback |
| 用户在烟台之外 | 轻提示「当前 MVP 仅覆盖烟台，已切换到烟台地图」，不阻塞 |
| 当日潮汐数据缺失 | 显示「潮汐数据加载中」占位（兜底，正常不会发生） |
| 地图 SDK 加载失败 | 全屏显示重试按钮 |

---

## 7. 项目结构

```
sea/
├── src/
│   ├── pages/index/
│   │   ├── index.vue                # 唯一主页
│   │   └── index.scss
│   ├── components/
│   │   ├── SpotMap.vue              # 高德地图封装
│   │   ├── SpotDetailDrawer.vue     # 底部抽屉
│   │   ├── TideChart.vue            # 潮汐曲线
│   │   ├── SeafoodTags.vue          # 海货标签组
│   │   └── PhotoGallery.vue         # 照片轮播
│   ├── composables/
│   │   ├── useLocation.js           # 定位（H5 + 小程序双适配）
│   │   ├── useNearestSpot.js        # 找最近赶海点
│   │   ├── useTide.js               # 潮汐 + 最佳窗口
│   │   └── useMap.js                # 地图 SDK 封装
│   ├── data/
│   │   ├── spots.json
│   │   ├── tides/
│   │   │   ├── yantai.json
│   │   │   ├── longkou.json
│   │   │   ├── penglai.json
│   │   │   └── weihai-west.json
│   │   └── seafoods.json
│   ├── utils/
│   │   ├── distance.js              # Haversine
│   │   ├── tide-windows.js          # 最佳窗口计算
│   │   └── coord.js                 # WGS84 ↔ GCJ-02 坐标转换
│   ├── static/spots/                # 赶海点照片
│   ├── App.vue
│   ├── main.js
│   ├── pages.json                   # uni-app 路由配置
│   └── manifest.json                # H5 + 微信小程序清单
├── tests/
│   ├── utils/
│   │   ├── distance.test.js
│   │   └── tide-windows.test.js
│   └── composables/
│       └── useNearestSpot.test.js
├── docs/superpowers/specs/
│   └── 2026-05-03-yantai-ganhai-app-design.md
├── vite.config.js
└── package.json
```

**组织原则**：按职责分目录（不按文件类型混放）；composables 是 Vue 3 复用单元，每个文件单一职责；utils 都是纯函数，便于单测。

---

## 8. 部署

| 项 | 选择 |
|---|---|
| 构建命令 | `npm run build:h5` → `dist/build/h5/` |
| 托管 | Vercel（CDN、自动 HTTPS、免费） |
| 域名 | 暂用 `*.vercel.app`，后续可绑自有域名 |
| 高德 Key 注入 | `VITE_AMAP_KEY` 环境变量，构建时打包 |
| Key 安全 | 高德控制台绑定 Vercel 域名 Referer 白名单 |
| CI | GitHub Actions: `main` 分支推送 → 构建 → 部署 |

---

## 9. 未来迁移到微信小程序的抽象点

uni-app 同源能让 90% 代码直接复用，但**有 5 处必须在 MVP 就抽象好**：

| 关注点 | H5 写法 | 小程序写法 | 抽象方案 |
|---|---|---|---|
| 定位 API | `navigator.geolocation` | `wx.getLocation` | `composables/useLocation.js` 内用 `#ifdef H5 / MP-WEIXIN` 条件编译 |
| 地图组件 | 高德 Web JS SDK | 高德小程序插件 / `<map>` 组件 | `components/SpotMap.vue` 用 `#ifdef` 提供两套实现 |
| 图片资源 | `/static/...` 直接打包 | 小程序对 static 有 2MB 限制 | 大图后期走 CDN，小图保留 static |
| HTTP 请求 | `fetch` | `wx.request` | 统一用 `uni.request` |
| 本地存储 | `localStorage` | `wx.setStorageSync` | 统一用 `uni.setStorageSync` |

**关键纪律**：永远不直接写 `wx.*` 或 `window.*`，全部走 `uni.*` 抽象层。

---

## 10. 测试策略

| 层 | 覆盖 | 工具 |
|---|---|---|
| 纯函数（utils） | 100%，重点边界（跨日窗口、午夜潮汐） | Vitest |
| Composables | 关键路径（定位 fallback、最近点计算） | Vitest |
| 组件 | MVP 暂不写 | — |
| E2E | MVP 暂不写（地图/定位 E2E 成本高于价值） | — |

**手动验收清单**（在 README）：
- [ ] 烟台市内打开 → 正确定位、显示所有 marker
- [ ] 拒绝定位权限 → fallback 到烟台中心，「找最近」按钮变灰
- [ ] 点击任一 marker → 弹出抽屉、显示照片和潮汐
- [ ] 「今日最佳赶海时间」窗口与潮汐数据一致
- [ ] 异地打开（如北京） → 提示但不阻塞

---

## 11. 待运营准备的内容（非工程任务）

实施前后由运营/PM 提前准备：

- [ ] 烟台 10-20 个赶海点的调研（坐标、难度、海货种类、注意事项）
- [ ] 每个点位 3-5 张代表性海货照片
- [ ] 4 个潮汐站点的 2026 全年潮汐数据（从国家海洋预报台抓取）
- [ ] 高德开放平台账号 + Web JS API key 申请

---

## 12. 不在范围内（明确 YAGNI）

- 用户上传照片 / UGC 标记
- 登录注册 / 用户系统
- 烟台之外的城市
- 实时潮汐 API 接入
- 评论、收藏、分享、社交
- 离线缓存 / PWA
- 多语言

这些都不影响核心使用价值，留待后续迭代。
