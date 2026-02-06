# Axios 实例对比：`api` vs `apiClient`

## 📊 概览

项目中有两个主要的 axios 实例，用于不同的用途：

| 特性 | `api` | `apiClient` |
|------|-------|-------------|
| **用途** | Gitea API 调用 | 应用内部 API 调用 |
| **baseURL** | Gitea 服务器地址 | 应用自身地址 |
| **认证** | 自动添加 Gitea token | 无自动认证 |
| **文件位置** | `src/lib/request/axios.ts` | `src/lib/request/api.ts` |

---

## 🔵 `api` 实例 - Gitea API 专用

### 定义位置
`src/lib/request/axios.ts`

### 用途
**专门用于调用 Gitea API**（外部服务）

### 配置特点

```typescript
export const api = axios.create({
    baseURL: "", // 初始为空，在拦截器中动态设置
    timeout: 60000,
    headers: {
        "Content-Type": "application/json",
    }
})
```

### 关键特性

1. **动态 baseURL**
   - 在请求拦截器中动态设置为 Gitea 服务器地址
   - 从 `NEXT_PUBLIC_GITEA_API_URL` 环境变量获取
   - 使用 `getGiteaEndpoint()` 函数

2. **自动认证**
   - 自动添加 Gitea Access Token
   - 请求头格式：`Authorization: token <token>`
   - Token 从 `getToken()` 获取（环境变量或 localStorage）

3. **详细日志**
   - 开发环境下输出详细的请求日志
   - 包含 Gitea 服务器地址、请求 URL、Token 状态等
   - 网络错误时提供详细的诊断信息

4. **响应拦截器**
   - 在 `src/lib/request/interceptors.ts` 中定义
   - 统一处理 Gitea API 错误
   - 提供网络错误的详细诊断

### 使用场景

```typescript
// 示例：调用 Gitea API
import { api } from "@/src/lib/request/axios"

// 创建仓库
const response = await api.post("/api/v1/user/repos", {
    name: "my-repo",
    description: "My repository"
})

// 获取仓库列表
const repos = await api.get("/api/v1/user/repos")
```

### 实际请求 URL
```
https://gitea.example.com/api/v1/user/repos
```

---

## 🟢 `apiClient` 实例 - 应用内部 API 专用

### 定义位置
`src/lib/request/api.ts`

### 用途
**用于调用应用内部的 Next.js API 路由**（如 `/api/git/push`, `/api/git/revert` 等）

### 配置特点

```typescript
export const apiClient = axios.create({
    baseURL: typeof window !== "undefined" 
        ? window.location.origin 
        : getBaseUrl(),
    timeout: 60000,
    headers: {
        "Content-Type": "application/json",
    },
})
```

### 关键特性

1. **固定 baseURL**
   - 客户端：使用 `window.location.origin`（自动获取当前域名）
   - 服务端：使用 `getBaseUrl()`（从环境变量获取或默认 `http://localhost:3000`）
   - **不指向外部服务，只指向应用自身**

2. **无自动认证**
   - 不自动添加认证头
   - 如果需要认证，可以在请求拦截器中添加
   - 或者使用 Better Auth 的 `authClient`

3. **通用错误处理**
   - 统一的错误处理逻辑
   - 区分不同类型的错误（响应错误、请求错误、其他错误）
   - 输出错误日志

4. **简洁配置**
   - 没有 Gitea 特定的日志
   - 专注于应用内部 API 调用

### 使用场景

```typescript
// 示例：调用应用内部 API
import { apiClient } from "@/src/lib/request/api"

// Git push API
const result = await apiClient.post("/api/git/push", {
    sourceRepoUrl: "...",
    giteaRepoUrl: "...",
    owner: "...",
    repo: "..."
})

// Git revert API
const result = await apiClient.post("/api/git/revert", {
    giteaRepoUrl: "...",
    owner: "...",
    repo: "...",
    targetCommitHash: "..."
})

// 文件下载（通过代理）
const blob = await apiClient.get("/api/gitea/proxy?path=...&download=true", {
    responseType: 'blob'
})
```

### 实际请求 URL
```
http://localhost:3000/api/git/push
http://localhost:3000/api/git/revert
http://localhost:3000/api/gitea/proxy?path=...
```

---

## 🔄 使用流程对比

### 场景 1：调用 Gitea API（外部服务）

```
前端代码
    ↓
使用 `api` 实例
    ↓
请求拦截器：
  - 设置 baseURL = Gitea 服务器地址
  - 添加 Authorization: token <token>
    ↓
发送请求到：https://gitea.example.com/api/v1/...
    ↓
响应拦截器处理错误
```

### 场景 2：调用应用内部 API

```
前端代码
    ↓
使用 `apiClient` 实例
    ↓
请求拦截器：
  - baseURL = window.location.origin
  - 无自动认证
    ↓
发送请求到：http://localhost:3000/api/...
    ↓
Next.js API 路由处理
    ↓
（可选）API 路由内部使用 `api` 调用 Gitea
    ↓
响应拦截器处理错误
```

---

## 📝 代码示例对比

### 使用 `api`（Gitea API）

```typescript
import { api } from "@/src/lib/request/axios"

// 直接调用 Gitea API
const response = await api.post("/api/v1/user/repos", {
    name: "my-repo",
    description: "My repository"
})

// 实际请求：
// POST https://gitea.example.com/api/v1/user/repos
// Headers: Authorization: token <gitea-token>
```

### 使用 `apiClient`（应用内部 API）

```typescript
import { apiClient } from "@/src/lib/request/api"

// 调用应用内部的 API 路由
const response = await apiClient.post("/api/git/push", {
    sourceRepoUrl: "...",
    giteaRepoUrl: "..."
})

// 实际请求：
// POST http://localhost:3000/api/git/push
// Headers: Content-Type: application/json
```

---

## 🎯 选择指南

### 使用 `api` 当：
- ✅ 需要直接调用 Gitea API
- ✅ 需要 Gitea 认证
- ✅ 在服务端代码中调用 Gitea（不使用代理）

### 使用 `apiClient` 当：
- ✅ 调用应用内部的 Next.js API 路由（`/api/*`）
- ✅ 需要调用 Git 操作 API（`/api/git/push`, `/api/git/revert`）
- ✅ 需要通过代理调用 Gitea（`/api/gitea/proxy`）
- ✅ 调用其他应用内部 API

---

## 🔍 实际使用情况

### `api` 的使用位置
- `src/services/gitea.ts` - Gitea 服务层（服务端直接调用）
- `src/app/api/gitea/createRepo.ts` - Gitea 仓库创建 API

### `apiClient` 的使用位置
- `src/services/gitea.ts` - 通过代理调用 Gitea（`proxyRequest` 函数）
- `src/app/workbench/datamanagement/dataset/create-new-version/page.tsx` - Git push API
- `src/app/workbench/datamanagement/dataset/dataset-details/[details]/page.tsx` - Git revert API
- `src/app/storage/provider/s3.ts` - 文件下载

---

## ⚠️ 注意事项

1. **不要混用**
   - 调用 Gitea API → 使用 `api`
   - 调用应用内部 API → 使用 `apiClient`

2. **CORS 问题**
   - 客户端直接调用 Gitea API 可能遇到 CORS 问题
   - 解决方案：使用 `apiClient` 调用 `/api/gitea/proxy` 代理路由

3. **认证方式**
   - `api`：自动添加 Gitea token
   - `apiClient`：无自动认证（需要手动添加或使用 Better Auth）

4. **baseURL 设置**
   - `api`：动态设置，指向 Gitea 服务器
   - `apiClient`：固定设置，指向应用自身

---

## 📚 总结

| 方面 | `api` | `apiClient` |
|------|-------|-------------|
| **目标** | Gitea 服务器 | 应用自身 |
| **baseURL** | `https://gitea.example.com` | `http://localhost:3000` |
| **认证** | 自动（Gitea token） | 无（或手动） |
| **用途** | 外部服务调用 | 内部 API 调用 |
| **日志** | 详细的 Gitea 日志 | 通用错误日志 |

**核心区别**：`api` 用于外部服务（Gitea），`apiClient` 用于应用内部 API 路由。
