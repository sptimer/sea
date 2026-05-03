# 烟台赶海地图

帮你在山东烟台沿海找到最适合赶海的地方。

## 开发

```bash
npm install
cp .env.example .env.local   # 填入高德 Web JS API key
npm run dev:h5
```

## 测试

```bash
npm test
```

## 构建

```bash
npm run build:h5
```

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
