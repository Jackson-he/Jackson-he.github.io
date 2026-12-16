# Vue 3 项目展示网站

这是当前站点的 Vue 3 重构版本，使用 `Vite + Vue Router` 管理首页和各个项目页面，并通过 GitHub Actions 自动发布到 GitHub Pages。

## 技术栈

- Vue 3
- Vue Router 4
- Vite 5
- 原生 Fetch API
- GitHub Actions

## 目录结构

```text
Jackson-he.github.io/
├── .github/workflows/
│   └── deploy-pages.yml          # GitHub Pages 自动部署工作流
├── index.html                    # Vite 入口页面
├── package.json                  # 仓库内前端依赖与脚本
├── vite.config.mjs               # Vite 配置
├── src/
│   ├── App.vue                   # 根组件
│   ├── main.js                   # Vue 启动入口
│   ├── router/
│   │   └── index.js              # 路由配置
│   ├── pages/
│   │   ├── HomePage.vue          # 首页
│   │   ├── CompliancePage.vue    # 内容合规检测
│   │   ├── EnglishHomePage.vue   # 英语积累系统首页
│   │   ├── EnglishModeListPage.vue
│   │   ├── EnglishPatternDetailPage.vue
│   │   ├── SportPredictionPage.vue
│   │   └── ToolsPage.vue
│   └── styles.css                # 全局样式
├── projects/
│   ├── creative/index.html       # history 模式入口页
│   ├── data-viz/
│   │   ├── data.js               # 英语积累系统静态数据
│   │   ├── index.html            # history 模式入口页
│   │   ├── mode-list.html        # 英语模式分享入口页
│   │   └── pattern-detail.html   # 英语详情分享入口页
│   ├── game/index.html           # history 模式入口页
│   ├── tools/index.html          # history 模式入口页
│   └── vesper-broomflight/
│       ├── index.html            # 游戏页面 history 模式入口页
│       ├── game.html             # 自包含 3D 游戏静态页面
│       └── source/               # 游戏源码与构建脚本
├── public/
│   ├── 404.html                  # GitHub Pages history 回退页
│   ├── social-share-cover.png    # 分享卡片封面图
│   ├── social-share-cover.svg    # 分享卡片矢量源图
├── scripts/
│   └── generate-share-cover.mjs  # 生成分享封面图
└── dist/                         # 本地构建产物（已忽略）
```

## 本地开发

进入仓库目录后运行：

```bash
npm install
npm run dev
```

## 生产构建

```bash
npm run build
```

构建结果输出到 `dist/`，由 GitHub Actions 自动上传并部署到 GitHub Pages。

## GitHub Pages 自动部署

工作流文件：`.github/workflows/deploy-pages.yml`

触发方式：

- 推送到 `gh-pages` 分支时自动部署
- 在 GitHub Actions 页面手动触发 `workflow_dispatch`

仓库需要在 GitHub Pages 设置中选择：

- **Build and deployment** → **Source** → `GitHub Actions`

## 路由说明

- `/`：首页
- `/projects/game`：内容合规检测
- `/projects/data-viz`：英语积累系统
- `/projects/data-viz/mode/:modeId`：英语模式列表
- `/projects/data-viz/mode/:modeId/pattern/:patternIndex`：英语模式详情
- `/projects/creative`：赛事预测查询
- `/projects/tools`：工具应用
- `/projects/vesper-broomflight`：暮星堡 3D 扫帚飞行游戏
- `/projects/vesper-broomflight/game.html`：自包含 3D 游戏静态页面

GitHub Pages 下为保证 history 模式可刷新和可直达，仓库额外提供了 `public/404.html` 回退页。
其中固定项目页通过多入口 HTML 直接挂载应用；英语模式详情保留了 `mode-list.html` 和 `pattern-detail.html` 作为分享入口页。


## Stock Transition

- 路由入口：`/projects/stock-transition`
- GitHub Pages 部署时页面为静态前端，需要单独部署 `stock-transition` 后端 API
- 页面支持配置 `API Base URL`，并会把该地址保存在浏览器本地存储

## Vesper Keep

- 站点入口：`/projects/vesper-broomflight`，通过 iframe 嵌入静态游戏
- 静态游戏：`/projects/vesper-broomflight/game.html`
- 源码与构建脚本保存在 `projects/vesper-broomflight/source/`
- 在 `source/` 目录执行 `npm ci && npm run build` 可直接覆盖 `projects/vesper-broomflight/game.html`
