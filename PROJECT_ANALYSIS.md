# Tensor OS 项目深度分析

## 📋 项目概述

**Tensor OS** 是一个基于 Next.js 的全栈 Web 应用，专注于模型和数据集管理，集成了 Gitea 作为版本控制系统。

---

## 🛠️ 技术栈

### 前端技术
- **Next.js 16.1.4** - React 框架，使用 App Router
- **React 19.2.3** - UI 库
- **TypeScript 5** - 类型安全
- **Tailwind CSS 4** - 样式框架
- **shadcn-ui** - UI 组件库（基于 Radix UI）
- **Zustand 5.0.11** - 状态管理（**必须使用**）
- **Axios 1.13.4** - HTTP 客户端（**前端后端通信必须使用，禁止 Fetch API**）
- **Lucide React** - 图标库

### 后端技术
- **Better Auth 1.4.17** - 认证系统
- **Drizzle ORM 0.45.1** - 数据库 ORM
- **PostgreSQL** - 关系型数据库
- **Drizzle Kit 0.31.8** - 数据库迁移工具

### 开发工具
- **Playwright 1.58.1** - E2E 测试框架
- **ESLint** - 代码检查
- **Docker** - 容器化（根据规则提及）

### 存储与集成
- **S3 (s3mini)** - 对象存储
- **Gitea API** - Git 仓库管理
- **Git 操作** - 通过 Node.js child_process 执行

---

## 📐 项目架构

### 目录结构

```
tensor-os/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/                # API 路由
│   │   │   ├── auth/           # 认证 API
│   │   │   ├── git/            # Git 操作 API (push, revert)
│   │   │   ├── gitea/          # Gitea 代理 API
│   │   │   └── model-repo/     # 模型仓库 API
│   │   ├── workbench/          # 工作台主应用
│   │   │   ├── customization/  # 模型定制（微调、评估、仓库）
│   │   │   ├── datamanagement/ # 数据管理（数据集、知识库）
│   │   │   ├── concept/        # 概念管理
│   │   │   ├── dataprepara/    # 数据准备
│   │   │   └── modelinfe/      # 模型推理
│   │   ├── storage/            # 存储配置和提供者
│   │   └── layout.tsx           # 根布局
│   ├── components/             # React 组件
│   │   ├── ui/                 # shadcn-ui 组件
│   │   └── [业务组件]
│   ├── services/               # 业务服务层
│   │   ├── auth.ts             # 认证服务（Gitea token 管理）
│   │   └── gitea.ts            # Gitea API 服务
│   ├── lib/                    # 工具库
│   │   ├── auth.tsx            # Better Auth 配置
│   │   ├── request/            # HTTP 请求配置（Axios）
│   │   └── urls/               # URL 工具
│   ├── db/                     # 数据库
│   │   └── schema.tsx          # Drizzle 模式定义
│   ├── types/                  # TypeScript 类型定义
│   └── utils/                  # 工具函数
├── tests/                      # Playwright E2E 测试
├── drizzle/                    # 数据库迁移文件
└── public/                     # 静态资源
```

### 数据流架构

```
┌─────────────┐
│   Browser   │
│  (React UI)  │
└──────┬──────┘
       │ Axios (必须)
       ▼
┌─────────────┐
│ Next.js API │
│   Routes    │
└──────┬──────┘
       │
       ├──► Gitea API (通过代理)
       ├──► PostgreSQL (通过 Drizzle)
       ├──► S3 Storage
       └──► Git Operations (child_process)
```

---

## 📜 核心规则与要求

### 1. 代码质量要求

#### 函数长度
- **所有函数不应超过 150 行**
- **每个文件不应超过 800 行**

#### 组件设计
- **单一职责原则**：每个 React 组件只负责一个功能
- **查看 `components` 文件夹**：重用现有组件，不要重复造轮子
- **抽象层和模块化**：为重复逻辑构建抽象层

#### 代码风格
- **简洁专业**：不要重新发明轮子
- **避免硬编码值**：使用配置或常量

### 2. 前端开发规范

#### UI/UX
- **阅读 shadcn-ui 和 Tailwind CSS 文档**：在编写代码前
- **用户导向**：思考最佳布局和 UX 交互
- **语义化颜色**：使用语义颜色类名，而非直接颜色类名
  - ✅ `text-destructive` 
  - ❌ `text-red-500`

#### 样式
- **仅使用 shadcn-ui 样式和 Tailwind CSS 类名**
- **不使用内联样式或 CSS 模块**

#### HTTP 通信
- **Axios 独占**：前端和后端通信必须使用 Axios
- **禁止 Fetch API**：此限制不适用于第三方库

### 3. 状态管理

- **Zustand 必须使用**：用于项目状态管理
- **不使用 Context API 或 Redux**（除非 Zustand 无法满足）

### 4. 数据持久化

- **Metadata 必须存储在数据库**：不使用 localStorage 存储元数据
- **localStorage 仅用于**：临时数据、用户偏好设置等

### 5. 测试要求

- **为每个功能编写 Playwright E2E 测试**
- **完成每个任务后运行测试**：进行回归测试

---

## 🗄️ 数据库架构

### 核心表结构

#### 认证相关（Better Auth）
- `user` - 用户表
- `session` - 会话表
- `account` - 账户表（支持多提供商）
- `verification` - 验证表

#### 业务表
- `pipelines` - 流水线表
- `modalities` - 模态表
- `models` - 模型表
- `model_repo` - 模型仓库表
- `docker_images` - Docker 镜像表
- `image_versions` - 镜像版本表
- `envs` - 环境表
- `onboarding` -  onboarding 表
- `api_audit_log` - API 审计日志表
- `version_check_tasks` - 版本检查任务表

### 关系定义
- 使用 Drizzle ORM 的 `relations` 定义外键关系
- 支持级联删除（`onDelete: "cascade"`）

---

## 🔐 认证系统

### Better Auth 配置

```typescript
// src/lib/auth.tsx
- 使用 Drizzle Adapter
- 支持邮箱密码认证
- 会话过期：7 天
- Cookie 缓存：5 分钟
```

### Gitea Token 管理

```typescript
// src/services/auth.ts
- 优先从环境变量获取：NEXT_PUBLIC_GITEA_TOKEN
- 其次从 localStorage 获取
- 提供 getToken(), setToken(), clearToken() 方法
```

---

## 🌐 API 架构

### API 路由分类

#### 1. 认证 API (`/api/auth/[...all]`)
- Better Auth 的 catch-all 路由
- 处理登录、注册、会话管理

#### 2. Gitea 代理 API (`/api/gitea/proxy`)
- **目的**：解决 CORS 跨域问题
- **方法**：POST, GET, PUT, DELETE
- **流程**：客户端 → Next.js API → Gitea API

#### 3. Git 操作 API

##### `/api/git/push`
- **功能**：执行 `git push` 到 Gitea 仓库
- **流程**：
  1. Clone/Pull 源仓库
  2. 添加 Gitea remote
  3. Push 到 Gitea
  4. 返回最新 commit hash

##### `/api/git/revert`
- **功能**：执行 `git reset --hard` 回退到指定 commit
- **流程**：
  1. Clone Gitea 仓库
  2. Reset 到目标 commit
  3. Force push 到 Gitea
  4. 返回回退后的 commit hash

#### 4. 模型仓库 API (`/api/model-repo`)
- 模型相关的 CRUD 操作

---

## 📦 服务层架构

### Gitea 服务 (`src/services/gitea.ts`)

#### 核心功能
1. **仓库管理**
   - `createRepositoryWithFiles()` - 创建仓库并上传文件
   - `migrateRepository()` - 迁移外部 Git 仓库
   - `deleteRepository()` - 删除仓库

2. **文件操作**
   - `getRepositoryFiles()` - 获取文件列表（支持分支/commit hash）
   - `getFileContent()` - 获取文件内容（支持版本）
   - `uploadFileWithLFS()` - 使用 Git LFS 上传文件

3. **版本控制**
   - `getBranches()` - 获取分支列表
   - `getCommitHistory()` - 获取提交历史
   - `getCommitCount()` - 获取提交数量

4. **工具函数**
   - `isGitRepositoryUrl()` - 检测是否为 Git 仓库 URL
   - `downloadFileFromUrl()` - 下载文件（禁止 Git 仓库 URL）

#### 代理模式
- **客户端**：使用 `/api/gitea/proxy` 代理
- **服务端**：直接调用 Gitea API

---

## 💾 存储架构

### S3 存储 (`src/app/storage/`)

#### 结构
```
storage/
├── config/          # 存储配置
├── provider/        # 存储提供者（S3Provider）
└── types.ts         # 类型定义
```

#### 功能
- 文件上传
- 文件下载
- 文件删除
- 文件内容获取

### 数据存储策略

#### 本地文件上传
- **存储位置**：S3
- **元数据**：localStorage（临时，应迁移到数据库）
- **文件路径**：`datasets/{datasetName}/{version}/...`

#### 公共链接匹配
- **存储位置**：Gitea 仓库
- **元数据**：localStorage（临时，应迁移到数据库）
- **版本控制**：通过 Git commit hash

---

## 🎨 UI 组件架构

### shadcn-ui 组件

#### 配置 (`components.json`)
- **风格**：new-york
- **图标库**：lucide
- **基础颜色**：neutral
- **CSS 变量**：启用

#### 常用组件
- `Button` - 按钮
- `Dialog` / `AlertDialog` - 对话框
- `DropdownMenu` - 下拉菜单
- `Sidebar` - 侧边栏
- `Card` - 卡片

### 自定义组件

#### 布局组件
- `AppSidebar` - 应用侧边栏
- `UserMenu` - 用户菜单
- `SearchForm` - 搜索表单

#### 业务组件
- `LoginForm` - 登录表单
- `SignupForm` - 注册表单
- `VersionSwitcher` - 版本切换器

---

## 🔄 数据流示例

### 模型上传流程

```
1. 用户选择文件/链接
   ↓
2. 前端验证
   ↓
3. 判断上传类型：
   ├─ 本地文件 → S3 上传
   └─ Git 链接 → Gitea 迁移
   ↓
4. 调用服务层
   ├─ giteaService.createRepositoryWithFiles()
   └─ s3Provider.uploadFile()
   ↓
5. 保存元数据到 localStorage（应迁移到数据库）
   ↓
6. 更新 UI
```

### 数据集版本创建流程

```
1. 用户创建新版本
   ↓
2. 验证 publicLink 匹配
   ↓
3. 调用 /api/git/push
   ├─ Clone/Pull 源仓库
   ├─ 添加 Gitea remote
   └─ Push 到 Gitea
   ↓
4. 获取 commit hash
   ↓
5. 保存版本数据（包含 commitHash）
   ↓
6. 更新 UI
```

### 版本删除流程（Git Revert）

```
1. 用户点击删除版本
   ↓
2. 显示 AlertDialog 确认
   ↓
3. 计算需要删除的版本（包括后续版本）
   ↓
4. 如果是公共链接匹配：
   ├─ 找到目标版本（前一个版本）
   ├─ 调用 /api/git/revert
   │  ├─ Clone Gitea 仓库
   │  ├─ git reset --hard <targetCommit>
   │  └─ git push --force
   └─ 删除版本数据
   ↓
5. 如果是本地文件：
   └─ 删除 S3 文件
   ↓
6. 更新 localStorage 和 UI
```

---

## 🧪 测试策略

### Playwright E2E 测试

#### 配置 (`playwright.config.ts`)
- **测试目录**：`./tests`
- **并行执行**：启用
- **重试策略**：CI 环境 2 次
- **浏览器**：Chromium, Firefox, WebKit

#### 测试要求
- **每个功能都要有 E2E 测试**
- **完成每个任务后运行测试**

---

## ⚠️ 已知问题与改进建议

### 1. 数据持久化问题

#### 当前状态
- **模型和数据集元数据存储在 localStorage**
- **不符合规则 11**：Metadata 应存储在数据库

#### 建议
- 创建 `models` 和 `datasets` 数据库表
- 迁移 localStorage 数据到数据库
- 使用 Drizzle ORM 进行 CRUD 操作

### 2. 错误处理

#### 当前状态
- 部分 API 调用缺少统一错误处理
- 错误信息不够详细

#### 建议
- 实现统一的错误处理中间件
- 使用 API 审计日志表记录错误

### 3. 类型安全

#### 当前状态
- 部分地方使用 `any` 类型
- 缺少严格的类型检查

#### 建议
- 完善类型定义
- 启用更严格的 TypeScript 配置

### 4. 性能优化

#### 建议
- 实现数据缓存策略
- 使用 React Query 或 SWR 进行数据获取
- 优化大文件上传（分片上传）

---

## 📝 开发最佳实践

### 1. 创建新功能时

1. **阅读相关文档**：shadcn-ui、Tailwind CSS
2. **查看现有组件**：重用而非重写
3. **遵循单一职责**：每个组件一个功能
4. **保持函数简短**：不超过 150 行
5. **编写 E2E 测试**：完成功能后立即测试

### 2. API 开发

1. **使用 Axios**：禁止 Fetch API
2. **通过代理调用 Gitea**：解决 CORS
3. **统一错误处理**：使用拦截器
4. **记录审计日志**：重要操作记录到数据库

### 3. 状态管理

1. **使用 Zustand**：创建 store
2. **避免过度使用**：简单状态用 useState
3. **持久化策略**：重要数据存数据库

### 4. 样式开发

1. **使用语义化类名**：`text-destructive` 而非 `text-red-500`
2. **遵循 shadcn-ui 风格**：保持一致性
3. **响应式设计**：考虑移动端

---

## 🔗 关键文件索引

### 配置文件
- `package.json` - 依赖和脚本
- `tsconfig.json` - TypeScript 配置
- `next.config.ts` - Next.js 配置
- `drizzle.config.ts` - 数据库配置
- `playwright.config.ts` - 测试配置
- `components.json` - shadcn-ui 配置

### 核心服务
- `src/services/gitea.ts` - Gitea API 服务
- `src/services/auth.ts` - 认证服务
- `src/lib/request/axios.ts` - Axios 配置
- `src/lib/auth.tsx` - Better Auth 配置

### 数据库
- `src/db/schema.tsx` - 数据库模式
- `drizzle/` - 迁移文件

### 类型定义
- `src/types/index.ts` - 核心类型

---

## 📚 参考资料

### 官方文档
- [Next.js 文档](https://nextjs.org/docs)
- [shadcn-ui 文档](https://ui.shadcn.com)
- [Tailwind CSS 文档](https://tailwindcss.com/docs)
- [Zustand 文档](https://zustand-demo.pmnd.rs)
- [Drizzle ORM 文档](https://orm.drizzle.team)
- [Better Auth 文档](https://www.better-auth.com)
- [Playwright 文档](https://playwright.dev)
- [Gitea API 文档](https://docs.gitea.com/api)

---

## 🎯 总结

Tensor OS 是一个**全栈、类型安全、测试驱动**的现代 Web 应用，强调：

1. **代码质量**：函数简短、组件单一职责、避免重复
2. **用户体验**：用户导向的 UI/UX 设计
3. **技术规范**：Axios 独占、Zustand 状态管理、数据库持久化
4. **测试覆盖**：每个功能都有 E2E 测试
5. **版本控制**：深度集成 Gitea，支持 Git 操作

遵循这些规则和最佳实践，可以确保代码质量、可维护性和用户体验。
