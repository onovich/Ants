# Ant Colony Sandbox
A mobile-first ant colony simulation rebuilt from a standalone HTML prototype into a Vite + React project with separated data, simulation, rendering, and UI layers.<br/>**一个从独立 HTML 原型重构为 Vite + React 工程的移动优先蚁群模拟器，现已拆分为数据、模拟、渲染与界面分层结构。**
## Overview
- The original prototype is preserved in `origin/index.html`, while the runnable app now lives in the root Vite project.<br/>**原始原型保留在 `origin/index.html`，当前可运行工程已迁移到仓库根目录的 Vite 项目。**
- The simulation keeps terrain digging, food placement, dirt filling, manual ant spawning, pheromone visualization, and the mobile-first HUD/toolbar layout from the source prototype.<br/>**当前模拟保留了原型中的地形挖掘、投放食物、填埋泥土、手动孵化蚂蚁、信息素显示，以及移动优先的顶部 HUD 与底部工具栏布局。**
- The current refactor establishes a Unity-friendly boundary: world parameters stay in `src/data`, colony rules and state updates live in `src/logic/engine`, the React bridge is kept in `src/logic/hooks`, and canvas/UI composition lives in `src/view`.<br/>**当前重构已经建立面向 Unity 迁移的边界：世界参数位于 `src/data`，群落规则与状态推进位于 `src/logic/engine`，React 桥接保留在 `src/logic/hooks`，Canvas 与 UI 组合位于 `src/view`。**
## Features
- Responsive full-screen canvas simulation tuned for touch and mouse pointer input.<br/>**支持触摸与鼠标指针输入的响应式全屏 Canvas 模拟。**
- Off-screen terrain rendering to avoid repainting the entire map for every tile mutation.<br/>**使用离屏地形画布，避免每次单元格变化都重绘整张地图。**
- BFS home-path rebuilding, pheromone diffusion, and colony reproduction remain isolated from React view code for future engine migration.<br/>**BFS 回巢路径重建、信息素扩散和蚁群繁衍逻辑已与 React 视图代码隔离，便于后续迁移到其他引擎。**
## Project Structure
- `src/data`: simulation constants, tool metadata, surface generation parameters, and HUD status helpers.<br/>**`src/data`：模拟常量、工具元数据、地表生成参数与 HUD 状态辅助逻辑。**
- `src/logic/engine`: ant colony state, terrain mutations, pheromone updates, pathfinding, and canvas renderer helpers.<br/>**`src/logic/engine`：蚁群状态、地形变更、信息素更新、寻路与画布渲染辅助模块。**
- `src/logic/hooks`: the React-side animation loop, resize handling, and pointer-to-engine bridge.<br/>**`src/logic/hooks`：React 侧动画循环、窗口缩放处理与指针输入桥接。**
- `src/view/screens` and `src/view/components`: screen composition, HUD, and tool controls.<br/>**`src/view/screens` 与 `src/view/components`：页面组装、HUD 与工具控件。**
## Development
- Install dependencies with `npm install`.<br/>**使用 `npm install` 安装依赖。**
- Start the local development server with `npm run dev`.<br/>**使用 `npm run dev` 启动本地开发服务器。**
- Create a production build with `npm run build`.<br/>**使用 `npm run build` 生成生产构建。**
## Deployment
- GitHub Pages is configured through `.github/workflows/deploy.yml`, and Vite uses `base: '/Ants/'` for repository-path hosting.<br/>**GitHub Pages 已通过 `.github/workflows/deploy.yml` 配置，且 Vite 使用 `base: '/Ants/'` 适配仓库子路径部署。**
- Repository URL: `git@github.com:onovich/Ants.git`.<br/>**仓库地址：`git@github.com:onovich/Ants.git`。**
- Expected Pages URL: `https://onovich.github.io/Ants/`.<br/>**预期 Pages 地址：`https://onovich.github.io/Ants/`。**
- In the GitHub repository settings, switch Pages Source to `GitHub Actions` before the first deployment check.<br/>**在首次验收前，请先到 GitHub 仓库设置中把 Pages Source 切换为 `GitHub Actions`。**