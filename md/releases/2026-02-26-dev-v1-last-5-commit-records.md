# dev-v1 最近五次提交记录（详细）

- 记录日期：2026-02-26
- 分支：`dev-v1`
- 记录范围（最近 5 次）：`68c6414` -> `17a8706`
- 记录目的：对每次提交的背景、改动、风险与回滚方案做可追溯存档

---

## 1) `68c6414` feat(model-repo): add file download via api proxy and harden gitea proxy typing

- 提交时间：2026-02-26 14:19:48 +0800
- 作者：Junxun `<GYJdhd@163.com>`
- 变更统计：5 files changed, 146 insertions(+), 12 deletions(-)

### 影响文件

- `src/app/api/model-repo/download/route.ts` (new)
- `src/app/workbench/customization/modelrepo/[modelcard]/page.tsx`
- `src/services/gitea/commits.ts`
- `src/services/gitea/files.ts`
- `src/services/gitea/repositories.ts`

### 背景与目标

- 背景：模型仓库页面只有“详情/预览”，缺少直接下载能力；Gitea proxy 返回值判空和类型约束不足。
- 目标：支持文件下载闭环；提升 proxy 调用健壮性。

### 主要改动

- 新增下载代理 API：`GET /api/model-repo/download`
  - 入参：`url`、`name`
  - 行为：后端拉取二进制并设置 `Content-Disposition` 返回给浏览器下载
- 模型卡页面新增“下载”按钮，调用 `apiClient` 拉取 blob 并触发下载
- Gitea 服务层补充 proxy 分支类型与空值防护，避免 `null` 结果直接透传
- 文件 URL 优先使用 `download_url`（减少跳 HTML 页）

### 风险与注意

- 下载接口当前允许按传入 URL 直连，后续建议补充域名白名单策略。
- Token 来源依赖环境变量，环境不一致时可能出现鉴权失败。

### 回滚方式

- `git revert 68c6414`

---

## 2) `27b5ea3` feat(workbench): improve sidebar trigger and navigation styling

- 提交时间：2026-02-26 14:19:55 +0800
- 作者：Junxun `<GYJdhd@163.com>`
- 变更统计：2 files changed, 18 insertions(+), 14 deletions(-)

### 影响文件

- `src/app/workbench/layout.tsx`
- `src/components/app-sidebar.tsx`

### 背景与目标

- 背景：侧边栏开合入口可发现性一般；导航层级视觉强调不均衡。
- 目标：提升侧边栏操作效率与导航可读性。

### 主要改动

- 在 `layout` 中增加更显眼的桌面侧边触发条与移动端触发位
- 调整导航分组标题和菜单项文字样式
- 将 `iconMap` 提升到组件外，减少渲染期重复创建

### 风险与注意

- 字号与权重变化可能影响既有视觉预期，需要产品/设计确认最终风格。

### 回滚方式

- `git revert 27b5ea3`

---

## 3) `2ea6ec3` chore: commit remaining workspace updates

- 提交时间：2026-02-26 14:21:08 +0800
- 作者：Junxun `<GYJdhd@163.com>`
- 变更统计：16 files changed, 1109 insertions(+), 10 deletions(-)

### 影响文件（按类别）

- shadcn 脚手架新增：
  - `components/ui/button.tsx` (new)
  - `components/ui/input.tsx` (new)
  - `components/ui/separator.tsx` (new)
  - `components/ui/sheet.tsx` (new)
  - `components/ui/sidebar.tsx` (new)
  - `components/ui/skeleton.tsx` (new)
  - `components/ui/tooltip.tsx` (new)
  - `hooks/use-mobile.ts` (new)
- 配置与依赖：
  - `components.json`
  - `pnpm-lock.yaml`
- 页面/样式/类型：
  - `src/app/globals.css`
  - `src/app/login/page.tsx`
  - `src/app/storage/types.ts`
  - `src/app/workbench/customization/modeleva/create-modeleva/page.tsx`
  - `src/app/workbench/customization/modelrepo/[modelcard]/markdownComponents.tsx`
  - `src/app/workbench/datamanagement/dataset/create-new-version/page.tsx`

### 背景与目标

- 背景：工作区存在多项未分组改动，需要整体入库以保持分支一致状态。
- 目标：一次性提交剩余改动，保证工作树清洁并可持续演进。

### 主要改动

- 引入 shadcn 新版组件脚手架与移动端判定 hook
- `components.json` 修正 shadcn css 路径到 `src/app/globals.css`
- 部分页面加 `Suspense` 包裹以增强渲染兼容性
- markdown code 渲染分支判断小幅调整
- storage 类型导出做精简

### 风险与注意

- 该提交为“汇总提交”，内容跨度较大，建议后续逐步按模块再拆解优化可维护性。

### 回滚方式

- `git revert 2ea6ec3`

---

## 4) `86af381` docs(release): add dev-v1 release notes record

- 提交时间：2026-02-26 14:23:44 +0800
- 作者：Junxun `<GYJdhd@163.com>`
- 变更统计：2 files changed, 51 insertions(+)

### 影响文件

- `md/README.md` (new)
- `md/releases/2026-02-26-dev-v1-release-notes.md` (new)

### 背景与目标

- 背景：缺少统一的发布记录存档位置和格式。
- 目标：建立 `md/releases` 发布记录体系并补首份记录。

### 主要改动

- 新增发布记录目录说明
- 新增首份 dev-v1 发布说明（覆盖推送范围与核心变更摘要）

### 风险与注意

- 文档提交无运行时风险；主要风险是记录粒度不足，需要后续完善。

### 回滚方式

- `git revert 86af381`

---

## 5) `17a8706` docs(release): expand release notes template and details

- 提交时间：2026-02-26 14:26:29 +0800
- 作者：Junxun `<GYJdhd@163.com>`
- 变更统计：2 files changed, 161 insertions(+), 24 deletions(-)

### 影响文件

- `md/README.md`
- `md/releases/2026-02-26-dev-v1-release-notes.md`

### 背景与目标

- 背景：发布记录初版信息偏简略，缺少风险/回滚/验证等关键字段。
- 目标：把记录模板升级到“可审计、可回滚、可复盘”级别。

### 主要改动

- 扩展记录规范：
  - 基本信息
  - commit 明细
  - 模块变更
  - 风险与回滚
  - 验证记录
  - 后续事项
- 对 `2026-02-26-dev-v1-release-notes.md` 做一次完整详细化改写

### 风险与注意

- 文档面变更，无代码运行风险。

### 回滚方式

- `git revert 17a8706`

---

## 验证与后续建议

- 验证建议：
  - 保持每次 push 后 1 份发布记录 + 如有需要补充关键 commit 专项记录
  - 在记录中补齐“已执行测试命令与结果”
- 后续可选优化：
  - 增加 `md/releases/index.md` 作为总目录
  - 增加脚本自动生成“最近 N 次提交记录草稿”
