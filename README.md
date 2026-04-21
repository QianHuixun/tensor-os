# Tensor OS

Tensor OS 是一个面向模型与数据资产管理场景的工作台应用，提供模型仓库、数据集管理、账号鉴权与基础协作入口，适合作为 AI 研发平台的业务骨架或内部管理台起点。

项目当前基于 Next.js 16、React 19、TypeScript、PostgreSQL 和 Drizzle ORM 构建，围绕“模型文件、数据集版本、用户会话、对象存储、代码仓库联动”这几类核心能力展开。

## 核心能力

- 模型仓库管理：支持本地上传、公共链接迁移、模型列表浏览、详情查看与下载。
- 数据集管理：支持创建数据集、发布新版本、查看明细、删除版本与数据集。
- 账号与会话：基于 Better Auth 提供注册、登录、会话管理等基础鉴权能力。
- 用户工作台：提供按业务域组织的侧边导航与常用功能入口。
- 文件与对象存储：支持对接 S3 兼容对象存储，承载模型、数据集和头像等文件资源。

## 技术栈

- 前端：Next.js 16、React 19、TypeScript
- UI：Tailwind CSS、Radix UI、Lucide
- 状态管理：Zustand
- 数据层：PostgreSQL、Drizzle ORM
- 鉴权：Better Auth
- 文件存储：S3 兼容对象存储
- 自动化测试：Playwright

## 适用场景

- AI 团队内部模型与数据资产管理平台
- 需要维护模型仓库和数据集版本的研发工作台
- 需要快速搭建“前端工作台 + 元数据管理 + 文件存储”的项目底座

## 本地开发

1. 安装依赖：

```bash
npm install
```

2. 准备环境变量：

```bash
cp .env.example .env.local
```

3. 按需配置以下依赖服务：

- PostgreSQL
- S3 兼容对象存储
- Gitea（如需仓库迁移/代码仓库联动能力）

4. 启动开发环境：

```bash
npm run dev
```

默认访问地址：

```text
http://localhost:3000
```

## 常用命令

```bash
npm run dev
npm run build
npm run lint
npm run test:e2e:db:reset
npx playwright test
```

## 目录概览

```text
src/app        页面与 API 路由
src/lib        类型、请求、工具、状态管理
src/services   业务服务封装
src/db         数据库连接与 schema
tests          E2E 测试
docs           项目文档与团队规范
```
