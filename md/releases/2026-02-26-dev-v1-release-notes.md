# Release Notes - dev-v1

- 发布日期：2026-02-26
- 分支：`dev-v1`
- 远端：`origin/dev-v1`
- 推送范围：`6a90f67..2ea6ec3`
- 对应 push：`dev-v1 -> origin/dev-v1`（已成功）

## Commit 列表

1. `68c6414` feat(model-repo): add file download via api proxy and harden gitea proxy typing
   - files:
     - `src/app/api/model-repo/download/route.ts` (new)
     - `src/app/workbench/customization/modelrepo/[modelcard]/page.tsx`
     - `src/services/gitea/commits.ts`
     - `src/services/gitea/files.ts`
     - `src/services/gitea/repositories.ts`
2. `27b5ea3` feat(workbench): improve sidebar trigger and navigation styling
   - files:
     - `src/app/workbench/layout.tsx`
     - `src/components/app-sidebar.tsx`
3. `2ea6ec3` chore: commit remaining workspace updates
   - files:
     - `components.json`
     - `components/ui/button.tsx` (new)
     - `components/ui/input.tsx` (new)
     - `components/ui/separator.tsx` (new)
     - `components/ui/sheet.tsx` (new)
     - `components/ui/sidebar.tsx` (new)
     - `components/ui/skeleton.tsx` (new)
     - `components/ui/tooltip.tsx` (new)
     - `hooks/use-mobile.ts` (new)
     - `pnpm-lock.yaml`
     - `src/app/globals.css`
     - `src/app/login/page.tsx`
     - `src/app/storage/types.ts`
     - `src/app/workbench/customization/modeleva/create-modeleva/page.tsx`
     - `src/app/workbench/customization/modelrepo/[modelcard]/markdownComponents.tsx`
     - `src/app/workbench/datamanagement/dataset/create-new-version/page.tsx`

## 模块变更明细

### 1) 模型仓库文件下载能力（核心）

- 背景：
  - 模型卡页面仅支持预览/详情，不支持直接下载文件。
  - Gitea 代理路径的类型约束较弱，`null/undefined` 返回时易出现隐式异常。
- 目标：
  - 支持从模型仓库文件列表一键下载。
  - 提升 Gitea 代理调用的稳定性与类型安全。
- 改动：
  - 新增下载代理接口 `GET /api/model-repo/download`：
    - 入参：`url`, `name`
    - 行为：服务端通过 axios 拉取远端文件二进制并回传附件流
    - 失败：返回 `500` + 错误说明
  - 模型卡文件列表新增“下载”按钮，前端通过 `apiClient` 调下载接口并触发浏览器下载。
  - Gitea 相关服务补充 proxy 类型定义与空值 guard，失败时显式抛错。
  - 文件 URL 选择优先 `download_url`，降低跳转 HTML 页导致下载失败概率。
- 用户侧效果：
  - 在“模型文件”标签页，点击“下载”可直接下载文件，无需跳转仓库页。

### 2) 工作台侧边栏交互与样式

- 背景：
  - 侧边栏开合入口不够显眼，移动端入口与桌面端表现不一致。
  - 导航标题和菜单字体层级可读性一般。
- 目标：
  - 提升侧边栏开合操作可发现性。
  - 优化导航视觉层级与信息密度。
- 改动：
  - `src/app/workbench/layout.tsx`
    - 增加桌面端悬浮触发条样式（侧边固定位置）
    - 增加移动端顶部触发区域
  - `src/components/app-sidebar.tsx`
    - 导航组标题样式由“强强调”调整为更轻的次级层级
    - 菜单项字号与权重调整，收藏占位项样式同步
    - `iconMap` 抽到组件外，避免每次渲染重建对象
- 用户侧效果：
  - 侧边栏更容易展开/收起，导航可读性提升。

### 3) 其他同步改动（一次性提交）

- 背景：
  - 工作区存在一批已修改但未分组提交的脚手架/兼容性改动。
- 主要内容：
  - shadcn 组件脚手架与 hook 文件落库（`components/ui/*`, `hooks/use-mobile.ts`）。
  - `components.json` 更新 shadcn CSS 路径到 `src/app/globals.css`。
  - 锁文件与样式细节同步（`pnpm-lock.yaml`, `src/app/globals.css`）。
  - 页面兼容性与类型导出微调：
    - `src/app/login/page.tsx`（Suspense 包裹）
    - `src/app/workbench/datamanagement/dataset/create-new-version/page.tsx`（Suspense 包裹）
    - `src/app/workbench/customization/modelrepo/[modelcard]/markdownComponents.tsx`（inline code 判断调整）
    - `src/app/storage/types.ts`（移除错误类型再导出）
    - `src/app/workbench/customization/modeleva/create-modeleva/page.tsx`（占位页）

## 风险与兼容性

- 下载代理接口当前按传入 `url` 直连下载，需在后续版本评估并补充 URL 白名单或域名约束策略。
- 下载接口 token 来源依赖环境变量（`NEXT_PUBLIC_GIT_TOKEN` / `NEXT_PUBLIC_GITEA_TOKEN`），环境不一致可能导致鉴权失败。
- 一次性提交（`2ea6ec3`）包含脚手架与兼容改动，建议后续按模块继续拆分优化历史可读性。

## 回滚建议

- 若仅需回滚下载能力：回滚 `68c6414`
- 若仅需回滚侧边栏交互样式：回滚 `27b5ea3`
- 若需回滚剩余脚手架与同步改动：回滚 `2ea6ec3`

## 验证记录

- 已验证：
  - `git push origin dev-v1` 成功
- 建议补充验证（发布后）：
  - `pnpm exec tsc --noEmit --incremental false`
  - 模型卡页面文件下载手工冒烟（小文件/大文件/无权限文件）
  - 侧边栏在桌面端与移动端的展开收起交互检查

## 后续事项

- [ ] 为下载接口补充域名白名单/安全策略
- [ ] 为模型文件下载链路新增 Playwright 回归用例
- [ ] 将脚手架相关改动逐步收敛到统一 UI 接入规范
