# Tensor OS 项目深度理解

## 1. 项目定位

Tensor OS 是一个面向 AI 研发平台的工作台应用，核心目标是管理模型资产、数据集资产和用户工作台入口。它不是单纯的前端页面集合，而是一个 Next.js 全栈项目：页面、API Route、数据库、认证、对象存储、Gitea 集成和 E2E 测试都在同一个仓库内。

当前项目最完整的业务闭环集中在五块：

- 账号注册、登录、会话保护。
- 侧边栏导航和收藏。
- 模型仓库：上传、迁移、列表、详情、下载、删除。
- 数据集：创建、版本管理、预览、删除。
- 用户头像：上传、读取、替换、删除旧对象。

## 2. 技术栈画像

- 框架：Next.js 16 App Router、React 19、TypeScript。
- UI：Tailwind CSS、Radix UI/shadcn 风格组件、Lucide 图标。
- 状态管理：Zustand，按业务域拆分 store。
- 请求层：项目内部 API 主要使用 `apiClient`，Gitea 请求有单独的 axios 实例和代理。
- 数据库：PostgreSQL + Drizzle ORM。
- 鉴权：Better Auth，邮箱密码登录。
- 文件存储：S3 兼容对象存储，底层使用 `s3mini`。
- 外部仓库：Gitea API + 服务端 Git 命令。
- 测试：Playwright，强调真实链路 E2E。

关键配置：

- `package.json`：依赖和命令。
- `next.config.ts`：根路径重定向到数据标注页，测试环境使用独立 `.next-playwright`。
- `playwright.config.ts`：启动 3100 端口、重建 Playwright 测试库、默认 Chromium。
- `drizzle.config.ts`：Drizzle 迁移配置。

## 3. 路由与页面结构

主要页面在 `src/app` 下：

- `/login`：登录页。
- `/signup`：注册页。
- `/workbench/*`：登录后的工作台区域。
- `/workbench/customization/modelrepo`：模型仓库列表。
- `/workbench/customization/modelrepo/upload`：模型上传。
- `/workbench/customization/modelrepo/[modelcard]`：模型详情。
- `/workbench/datamanagement/dataset`：数据集列表。
- `/workbench/datamanagement/dataset/create-dataset`：创建数据集。
- `/workbench/datamanagement/dataset/create-new-version`：新建数据集版本。
- `/workbench/datamanagement/dataset/dataset-details/[details]`：数据集详情和版本预览。

工作台布局由 `src/app/workbench/layout.tsx` 组织，顶部是品牌栏和用户菜单，主体由 `SidebarProvider`、`AppSidebar` 和内容区组成。

## 4. 鉴权模型

Better Auth 配置在 `src/lib/auth.tsx`：

- 使用 Drizzle Adapter 连接 PostgreSQL。
- 启用邮箱密码登录。
- 会话有效期 7 天。
- Cookie cache 5 分钟。
- `trustedOrigins` 依赖 `NEXT_PUBLIC_BASE_URL` 和若干本地开发地址。

路由保护在 `src/proxy.ts`：

- `/login`、`/signup` 和 `/api/**` 放行。
- 其他页面如果没有 session，会重定向到 `/login?redirect=原路径`。
- 测试环境可通过 `PLAYWRIGHT_BYPASS_AUTH=true` 绕过页面鉴权。

重要理解点：页面访问受保护，但 API Route 并不是统一受 `proxy.ts` 保护，因此每个敏感 API 必须自己做鉴权。当前收藏、头像 API 做了 session 校验；模型仓库、数据集、数据集版本、Git 操作等接口需要重点审查权限边界。

## 5. 数据模型

数据库 schema 在 `src/db/schema.tsx`。主要表分三类。

认证表：

- `user`
- `session`
- `account`
- `verification`

业务资产表：

- `model_repo`：模型仓库元数据。
- `datasets`：数据集元数据。
- `dataset_versions`：数据集版本元数据。
- `favorites`：用户收藏。

平台预留/历史表：

- `pipelines`
- `modalities`
- `models`
- `docker_images`
- `image_versions`
- `envs`
- `onboarding`
- `api_audit_log`
- `version_check_tasks`

需要特别注意：

- `datasets` 和 `dataset_versions` 是级联关系，`dataset_versions.dataset_id` 外键引用 `datasets.id`。
- `model_repo.files`、`datasets.files`、`dataset_versions.files`、`gitea_repo` 都用 JSONB 存储。
- `dataset_versions.id` 在 API 层被构造成 `${datasetId}:${version}`。
- 模型/数据集/版本 API 当前采用 PUT 全量替换表数据的方式，而不是单条增删改。

## 6. 状态管理

项目使用 Zustand，核心 store 包括：

- `useModelStore`：模型列表、拉取、添加、删除。
- `useModelCardStore`：模型详情页的文件树、README、分支、提交记录、文件预览。
- `useDatasetStore`：数据集列表、拉取、添加、更新、删除。
- `useDatasetVersionStore`：版本列表和版本替换。
- `useDatasetDetailsStore`：数据集详情、版本加载、文件预览、版本删除。
- `useCreateDatasetFormStore`：创建数据集表单状态。
- `useFavoritesStore`：收藏列表和切换收藏。
- `useUserAvatarStore`：头像读取、上传、删除。

整体风格是：页面组件保持 UI 和流程编排，跨页面状态和副作用沉到 store 或 service。

## 7. 模型仓库业务链路

### 7.1 模型列表

入口：`src/app/workbench/customization/modelrepo/page.tsx`

流程：

1. 页面加载后调用 `useModelStore.fetchModels()`。
2. `fetchModels()` 调用 `src/services/metadata.ts` 的 `getModels()`。
3. `getModels()` 请求 `/api/model-repo`。
4. API 从 `model_repo` 表读取并转换成前端 `Model` 类型。
5. 列表通过 `OutlinedCard` 展示。

删除模型：

1. 页面调用 `deleteModel(model.id)`。
2. store 先乐观更新列表。
3. 调用 `replaceModels(updatedModels)` 全量覆盖模型表。
4. 如果是本地上传，删除 S3 对象。
5. 如果是公共链接/Gitea，删除 Gitea 仓库。
6. 失败后尝试重新加载模型列表。

### 7.2 模型上传

入口：`src/app/workbench/customization/modelrepo/upload/page.tsx`

支持两种来源：

- 本地上传：选择文件夹，保留目录结构，上传到 S3。
- 公共链接：如果是 Git 仓库链接，迁移到 Gitea；如果是文件链接，创建 Gitea 仓库后上传文件。

本地上传流程：

1. 用户选择文件夹。
2. `useDrag` 获取文件列表。
3. `S3Provider.uploadFile()` 上传到 `models/{modelName}`。
4. 生成模型元数据。
5. `replaceModels([...existingModels, newModel])` 写入数据库。
6. `addModel(newModel)` 更新 Zustand。

公共链接流程：

1. 自动处理链接格式。
2. 动态导入 `giteaService`。
3. Git 仓库走 `createRepositoryWithFiles()` -> `migrateRepository()`。
4. 文件链接走 `createRepository()` + `downloadFileFromUrl()` + `uploadFileWithLFS()`。
5. 保存 `giteaRepo` 信息，包括 owner、repo、htmlUrl、cloneUrl。

### 7.3 模型详情

入口：`src/app/workbench/customization/modelrepo/[modelcard]/page.tsx`

本地模型：

- 根据 `files` 或 `fileKey` 构建文件树。
- 查找 README/README.md 并从 S3 读取。
- 小文件可预览，图片直接展示，文本通过 `S3Provider.getFileContentByKey()` 读取。

Gitea 模型：

- 加载分支列表。
- 获取提交数和提交记录。
- 递归读取仓库文件。
- 切换分支后重新加载文件和 README。
- 下载通过 `/api/model-repo/download` 代理。

## 8. 数据集业务链路

### 8.1 数据集列表

入口：`src/app/workbench/datamanagement/dataset/page.tsx`

流程：

1. 页面加载后调用 `useDatasetStore.fetchDatasets()`。
2. store 调用 `/api/datasets`。
3. 表格展示数据集名称、格式、最新版本、数据量、时间、创建者。
4. 支持搜索、分页、新建版本、删除数据集。

### 8.2 创建数据集

入口：`src/app/workbench/datamanagement/dataset/create-dataset/page.tsx`

创建表单被拆成三个组件：

- `BasicInfoCard`
- `DataFormatCard`
- `UploadCard`

本地上传流程：

1. 填写名称、描述、用途与格式、版本号。
2. 上传文件夹。
3. S3 路径为 `datasets/{datasetName}`。
4. 创建 `Dataset` 和 `DatasetVersion`。
5. 同时写入 `datasets` 和 `dataset_versions`。

公共链接流程：

1. Git 仓库链接走 Gitea 迁移。
2. 文件链接走 Gitea 创建仓库 + 文件上传。
3. 尝试获取主分支 commit hash。
4. 保存版本快照所需的 `commitHash` 和 `giteaRepo`。

### 8.3 新建数据集版本

入口：`src/app/workbench/datamanagement/dataset/create-new-version/page.tsx`

本地版本：

- 上传到 `datasets/{dataset.name}/{version}`。
- 保存一条新的 `DatasetVersion`。
- 如果历史没有 V1，会用数据集自身 files 补一条 V1。
- 更新数据集 latestVersion、dataVolume、updateTime。

公共链接版本：

- 要求与原始公共链接一致。
- 要求数据集已有 Gitea 仓库信息。
- 调用 `/api/git/push`，把源仓库强推到 Gitea 仓库 main。
- 保存返回的 commit hash，作为该版本快照。

### 8.4 数据集详情与版本删除

入口：

- `src/app/workbench/datamanagement/dataset/dataset-details/[details]/page.tsx`
- `src/app/workbench/datamanagement/dataset/dataset-details/useDatasetDetails.ts`
- `src/lib/stores/dataset/dataset-details.store.ts`

加载详情：

1. 先从数据集列表找到目标数据集。
2. 再从 `dataset_versions` 中找对应版本。
3. 如果是 Gitea 版本，根据 commit hash 加载对应文件快照。
4. 如果没有显式 V1，会根据数据集自身 files 或 Gitea 仓库补一个 fallback V1。

预览文件：

- 二进制扩展名不支持预览。
- link/Gitea 版本通过 Gitea contents API 读取。
- local/S3 版本通过对象存储 key 读取。

删除版本：

1. 删除指定版本以及它之后的所有版本。
2. link/Gitea 场景：
   - 如果删除后没有目标版本，删除整个 Gitea 仓库。
   - 如果存在前一个版本且有 commit hash，调用 `/api/git/revert` 做 `git reset --hard` 后强推。
3. local/S3 场景：删除对应版本文件。
4. 更新 `dataset_versions`。
5. 更新 `datasets.latestVersion`、`dataVolume`、`updateTime`。
6. 如果所有版本都删除，则删除数据集。

## 9. 收藏与头像

### 9.1 收藏

关键文件：

- `src/components/app-sidebar.tsx`
- `src/components/favorite-button.tsx`
- `src/lib/stores/favorites/favorites.store.ts`
- `src/app/api/favorites/route.ts`

流程：

1. 侧边栏挂载后调用 `fetchFavorites()`。
2. 收藏存在 `favorites` 表，按用户隔离。
3. 导航项 hover 后显示收藏按钮。
4. 添加收藏时 API 检查当前用户相同 URL 是否已存在。
5. “我的收藏”分组由数据库收藏动态生成。

### 9.2 头像

关键文件：

- `src/components/user-menu.tsx`
- `src/components/avatar-settings-dialog.tsx`
- `src/lib/stores/user/user-avatar.store.ts`
- `src/app/api/user/avatar/route.ts`
- `src/app/api/user/avatar/file/route.ts`
- `src/services/avatar/avatar-storage.ts`

流程：

1. 用户菜单打开或组件挂载时读取头像。
2. 上传时校验图片类型和 5MB 限制。
3. 文件上传到 `avatars/{userId}`。
4. `user.image` 保存对象 URL。
5. 返回给前端的是 `/api/user/avatar/file?key=...` 代理 URL。
6. 读取头像文件时校验 key 必须在当前用户头像目录下。
7. 替换头像后删除旧对象。

## 10. 外部系统集成

### 10.1 S3 兼容对象存储

实现：`src/app/storage/provider/s3.ts`

能力：

- 上传文件。
- 删除文件。
- 通过 key 读取文本内容。
- 通过 key 读取二进制内容。
- 通过 public URL 反推出对象 key。
- 检查对象是否存在。

重要风险点：当前配置读取了 `NEXT_PUBLIC_STORAGE_ACCESS_KEY_ID` 和 `NEXT_PUBLIC_STORAGE_SECRET_ACCESS_KEY`，意味着前端可能拿到对象存储凭据。生产环境应该改成服务端签名上传或服务端代理上传。

### 10.2 Gitea

服务入口：`src/services/gitea.ts`

拆分模块：

- `http.ts`：代理/直连模式、token、endpoint。
- `repositories.ts`：创建、迁移、删除仓库。
- `files.ts`：上传文件、下载公共文件、递归读取仓库文件、读取文件内容。
- `commits.ts`：分支、提交历史、提交数。

客户端会通过 `/api/gitea/proxy` 代理访问 Gitea，服务端可直接调用 Gitea API。

配置要点：

- `getGiteaEndpoint()` 当前读取的是 `NEXT_PUBLIC_GITEA_ENDPOINT`。
- 错误提示里有些地方写的是 `NEXT_PUBLIC_GITEA_API_URL`，命名存在不一致。
- token 有 `NEXT_PUBLIC_GITEA_TOKEN`、`NEXT_PUBLIC_GIT_TOKEN`、`NEXT_PUBLIC_GITEA_TOKEN` 等多处命名差异，需要统一。

### 10.3 Git 命令 API

关键路由：

- `/api/git/push`
- `/api/git/revert`

`/api/git/push`：

1. 创建临时目录。
2. `git clone` 源仓库。
3. 添加 Gitea remote。
4. `git push gitea {currentBranch}:main --force`。
5. 返回 commit hash。
6. 清理临时目录。

`/api/git/revert`：

1. clone Gitea 仓库。
2. `git reset --hard {targetCommitHash}`。
3. `git push --force`。
4. 返回回退后的 commit hash。

重要风险点：当前用 `exec` 拼接命令，输入来自请求体，存在命令注入风险；这些 API 也需要严格鉴权、参数白名单、仓库权限校验和审计。

## 11. API 分层

内部元数据 API：

- `GET/PUT /api/model-repo`
- `GET/PUT /api/datasets`
- `GET/PUT /api/dataset-versions`

用户 API：

- `/api/favorites`
- `/api/user/avatar`
- `/api/user/avatar/file`
- `/api/auth/[...all]`

外部集成代理：

- `/api/gitea/proxy`
- `/api/git/push`
- `/api/git/revert`
- `/api/model-repo/download`

当前 API 的一个共同问题是：模型、数据集、版本的 PUT 是“整表删除后再插入”。这种方式实现简单，但在多用户或并发场景下容易丢数据，也不利于权限隔离。

## 12. 测试策略

项目测试集中在 `tests/`：

- `regression.spec.ts`：登录、模型仓库、数据集、模型调优基础回归。
- `favorites.spec.ts`：收藏增删、刷新、跨上下文持久化。
- `avatar.integration.spec.ts`：头像上传、替换、旧对象删除。
- `workbench-core-flows.spec.ts`：真实链路核心流程，包括模型上传、公共链接迁移、模型详情、数据集创建、新建版本、删除。

测试数据库策略：

- `scripts/playwright-db.mjs` 从真实 `DATABASE_URL` 派生测试库。
- Playwright 启动前重建测试库 schema。
- Web server 使用 `NEXT_PUBLIC_BASE_URL=http://127.0.0.1:3100` 和测试库 `DATABASE_URL`。

测试文化：

- 文档要求尽量走真实业务链路，不鼓励只 mock 前端。
- 对关键 CRUD、上传、下载、删除都已有 E2E 覆盖。

## 13. 项目的关键设计取舍

### 13.1 Next.js 全栈一体化

页面和 API 在同一项目内，开发速度快，适合内部平台原型和中台类系统。但外部系统集成、文件上传和 Git 操作都放在同一层，也带来了权限和安全边界压力。

### 13.2 Zustand 管理跨页面状态

相比 Context，Zustand 让业务 store 更集中，便于跨页面复用。但当前一些 store 承担了较重的业务流程、网络请求和删除副作用，后续可以进一步拆 service。

### 13.3 元数据表使用 JSONB

文件列表和仓库信息用 JSONB 让开发更快，也能适应不同文件结构。但查询能力、数据校验、迁移和并发更新会更难，需要根据业务增长再拆表。

### 13.4 S3 与 Gitea 双存储模型

本地上传适合对象存储，公共 Git 链接适合迁移到 Gitea。这是合理分工。但用户在页面上看到的是统一的“模型/数据集”，因此代码里需要不断根据 `uploadType` 分支处理。

### 13.5 版本删除使用 Git reset + force push

这是简单直接的版本回退方式，可以让 Gitea 仓库状态与数据集版本列表对齐。但 force push 对审计、协作和历史保留不友好，生产环境需要谨慎。

## 14. 高风险与改进方向

优先级最高：

- 敏感 API 补鉴权与授权，尤其是模型、数据集、Gitea、Git 操作接口。
- 移除前端可见的对象存储密钥和 Gitea 高权限 token。
- 替换 shell 字符串拼接，使用 `spawn/execFile` 和严格参数校验。
- 将整表替换 PUT 改成单条 CRUD 或带版本号的事务更新。

中优先级：

- 统一环境变量命名，如 Gitea endpoint/token。
- 将模型、数据集、版本写入绑定用户或组织。
- 删除流程增加幂等和补偿机制，避免数据库删了但 S3/Gitea 没删干净。
- 文件预览增加大小限制、编码处理和更明确的二进制判断。
- 把时间字段统一成 timestamp，而不是部分字段存字符串。

可演进方向：

- 引入角色权限：管理员、普通用户、项目成员。
- 对上传引入任务队列，避免大文件和 Git 操作阻塞请求。
- 对模型仓库、数据集版本建立审计日志。
- 对外部对象存储使用预签名 URL。
- Gitea 迁移/同步状态持久化，而不是只靠页面进度。

## 15. 面试时应该能讲清楚的主线

如果被问“你负责的这个项目是什么”，可以按这条线讲：

Tensor OS 是一个 AI 研发工作台，主要解决模型和数据资产管理问题。前端用 Next.js App Router 和 React 19，状态用 Zustand，后端 API Route 接 Drizzle/Postgres 和 Better Auth。本地文件走 S3 兼容对象存储，公共 Git 链接走 Gitea 迁移。模型仓库支持上传、详情、分支、提交记录、下载；数据集支持创建、多版本、文件预览和删除回退。项目还用 Playwright 做真实链路 E2E，覆盖登录、收藏、头像、模型上传、数据集版本等核心流程。

如果被追问“最复杂的链路是什么”，可以讲数据集版本：

创建数据集时会同时保存数据集元数据和 V1 版本。本地上传将文件放到 S3 并保存 fileKey；公共 Git 链接会迁移到 Gitea 并保存 commit hash。新建版本时，本地继续上传到带版本号的目录，Git 链接则 push 到同一个 Gitea 仓库并记录新的 commit hash。详情页根据版本 commit hash 加载对应文件快照。删除版本时，会删除该版本及之后版本；如果是 Git 来源，会 reset 到前一个版本 commit 并 force push；如果是本地来源，则删除 S3 文件并更新元数据。

如果被追问“你会怎么优化”，优先讲安全和一致性：

当前最需要治理的是权限边界、凭据暴露、命令注入和整表替换写入。理想方案是把敏感上传和 Gitea/Git 操作全部下沉到服务端，API 做 session + 资源授权，Git 命令改成参数化 `spawn`，模型/数据集改成带事务和乐观锁的增量 CRUD，并补审计日志和后台任务。

