# 项目文档

## 1. 项目定位

`tensor-os` 是一个基于 Next.js 的工作台应用，面向模型与数据资产管理场景，当前重点能力包括：

- 账号注册/登录与会话管理（Better Auth）
- 模型仓库管理（本地上传、公共链接迁移、仓库浏览/下载）
- 数据集管理（创建数据集、版本演进、版本/数据集删除）
- 收藏导航（侧边栏收藏）
- 头像上传与对象存储清理

## 2. 当前业务能力概览

### 2.1 导航模块

侧边栏按业务域组织：

- 数据准备：数据标注、数据处理
- 模型推理：在线推理
- 模型定制：模型调优、模型仓库、模型评测
- 数据管理：数据集、知识库（预留）

参考：`src/components/app-sidebar.tsx`

### 2.2 模型仓库

- 支持本地文件夹上传到对象存储
- 支持公共 Git 链接迁移到 Gitea
- 支持模型列表、详情、提交记录与下载

关键文件：

- `src/app/workbench/customization/modelrepo/page.tsx`
- `src/app/workbench/customization/modelrepo/upload/page.tsx`
- `src/app/workbench/customization/modelrepo/[modelcard]/page.tsx`

### 2.3 数据集管理

- 创建数据集（本地上传/公共链接）
- 新建版本（本地上传或链接）
- 版本删除、数据集删除

关键文件：

- `src/app/workbench/datamanagement/dataset/page.tsx`
- `src/app/workbench/datamanagement/dataset/create-dataset/page.tsx`
- `src/app/workbench/datamanagement/dataset/create-new-version/page.tsx`
- `src/app/workbench/datamanagement/dataset/dataset-details/[details]/page.tsx`

### 2.4 鉴权与用户能力

- Better Auth 接入
- 头像上传、读取、删除
- 收藏增删查

关键文件：

- `src/lib/auth.tsx`
- `src/app/api/auth/[...all]/route.ts`
- `src/app/api/user/avatar/route.ts`
- `src/app/api/favorites/route.ts`

## 3. 技术栈

- 前端框架：Next.js 16 + React 19 + TypeScript
- UI：Tailwind CSS + Radix UI + Lucide
- 状态管理：Zustand
- 数据库：PostgreSQL + Drizzle ORM
- 鉴权：Better Auth
- 对象存储：s3mini（S3 兼容）
- 测试：Playwright（真实链路 E2E）

参考：`package.json`、`playwright.config.ts`

## 4. 目录结构（核心）

- `src/app/`：页面与 API Route
- `src/lib/`：鉴权、类型、request、store
- `src/services/`：Gitea/元数据/头像等服务封装
- `src/db/`：数据库连接与 schema
- `tests/`：E2E 测试与 helper
- `docs/`：团队规范与发布记录

## 5. 关键数据流

### 5.1 元数据持久化

模型、数据集、数据集版本通过以下 API 写入 PostgreSQL：

- `/api/model-repo`
- `/api/datasets`
- `/api/dataset-versions`

客户端调用入口：`src/services/metadata.ts`

### 5.2 文件存储

本地上传时由前端直接使用 `S3Provider` 写对象存储，落库时保存 `fileKey/fileUrl` 等元信息。

### 5.3 E2E 测试闭环

当前有真实链路回归用例：

- `tests/workbench-core-flows.spec.ts`

并新增了对象存储残留清理 helper：

- `tests/helpers/storage-cleanup.ts`

## 6. 本地开发与测试

### 6.1 常用命令

```bash
npm run dev
npm run lint
npm run test:e2e:db:reset
npx playwright test tests/workbench-core-flows.spec.ts --project=chromium-strict --workers=1
```

### 6.2 环境变量

建议区分：

- **仅服务端使用**：数据库密码、对象存储密钥、Gitea token
- **可公开**：前端展示所需、无敏感信息的配置

## 7. 项目评审结论（摘要）

当前项目具备较完整的工作台业务骨架，真实链路 E2E 已覆盖核心 CRUD 主流程；但在 **权限边界与凭据暴露** 上存在高风险，建议优先治理（详见下节）。

## 8. 高优先级治理清单

1. 所有高权限 API 增加鉴权与授权（至少登录校验 + 角色校验）。
2. 禁止在前端暴露对象存储/Gitea 私密凭据，改为服务端签名上传或服务端代理上传。
3. 移除基于字符串拼接的 shell `exec`，改为 `spawn/execFile` + 参数白名单。
4. 为敏感 API 增加审计日志、限流、防重放与输入校验。
5. 将“整表替换式 PUT”改为最小化增量写入，避免并发覆盖。

## 9. 建议里程碑

### M1（安全修复）

- 完成敏感接口鉴权
- 完成凭据下沉到服务端
- 修复 git 路由命令注入风险

### M2（稳定性）

- 元数据写入改为增量事务
- 增加并发冲突保护（版本号/乐观锁）

### M3（可运维性）

- 建立标准化 README + 部署手册 + 故障排查文档
- 补齐 API 文档与权限矩阵
