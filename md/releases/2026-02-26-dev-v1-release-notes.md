# Release Notes - dev-v1

- 发布日期：2026-02-26
- 分支：`dev-v1`
- 远端：`origin/dev-v1`
- 推送范围：`6a90f67..2ea6ec3`

## Commit 列表

1. `68c6414` feat(model-repo): add file download via api proxy and harden gitea proxy typing
2. `27b5ea3` feat(workbench): improve sidebar trigger and navigation styling
3. `2ea6ec3` chore: commit remaining workspace updates

## 变更摘要

### 1) 模型仓库下载能力（核心）

- 新增下载代理接口：`src/app/api/model-repo/download/route.ts`
- 模型卡页面支持文件下载：`src/app/workbench/customization/modelrepo/[modelcard]/page.tsx`
- Gitea proxy 分支补充类型与空值保护：
  - `src/services/gitea/commits.ts`
  - `src/services/gitea/files.ts`
  - `src/services/gitea/repositories.ts`

### 2) 工作台侧边栏交互与样式

- 侧边栏触发器交互和布局优化：`src/app/workbench/layout.tsx`
- 侧边栏导航样式优化：`src/components/app-sidebar.tsx`

### 3) 其他同步改动（一次性提交）

- shadcn 组件与 hooks 同步：
  - `components/ui/*.tsx`
  - `hooks/use-mobile.ts`
- 配置与样式同步：
  - `components.json`
  - `pnpm-lock.yaml`
  - `src/app/globals.css`
- 其他页面/类型调整（包含若干兼容修正）

