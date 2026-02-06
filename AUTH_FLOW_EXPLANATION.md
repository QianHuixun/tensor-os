# 认证流程详解

## 是的，登录登出确实是通过数据库查询实现的！

项目使用 **Better Auth** 框架，它会在后台自动进行数据库查询操作。

---

## 📊 数据库表结构

### 1. `user` 表 - 存储用户基本信息
```typescript
{
  id: string           // 用户ID（主键）
  name: string          // 用户名
  email: string         // 邮箱（唯一）
  emailVerified: boolean // 邮箱是否已验证
  image: string         // 头像URL
  createdAt: timestamp  // 创建时间
  updatedAt: timestamp  // 更新时间
}
```

### 2. `account` 表 - 存储认证凭证
```typescript
{
  id: string                    // 账户ID（主键）
  accountId: string             // 账户标识
  providerId: string            // 提供商ID（如 "credential"）
  userId: string                // 关联的用户ID（外键）
  password: string              // 加密后的密码 ⚠️
  accessToken: text             // 访问令牌
  refreshToken: text            // 刷新令牌
  createdAt: timestamp          // 创建时间
  updatedAt: timestamp         // 更新时间
}
```

### 3. `session` 表 - 存储用户会话
```typescript
{
  id: string           // 会话ID（主键）
  token: string        // 会话令牌（唯一）
  userId: string       // 关联的用户ID（外键）
  expiresAt: timestamp // 过期时间
  ipAddress: string    // IP地址
  userAgent: string    // 用户代理
  createdAt: timestamp // 创建时间
  updatedAt: timestamp // 更新时间
}
```

---

## 🔄 认证流程详解

### 1. 注册流程（Sign Up）

```typescript
// 前端调用
authClient.signUp.email({
  email: "user@example.com",
  password: "password123",
  name: "John Doe"
})
```

**数据库操作流程：**

```
1. 前端发送 POST 请求到 /api/auth/sign-up
   ↓
2. Better Auth 处理请求：
   a. 查询 user 表：SELECT * FROM user WHERE email = 'user@example.com'
      - 如果已存在 → 返回错误 "邮箱已被注册"
   ↓
3. 如果邮箱不存在，执行以下操作：
   a. 插入 user 表：
      INSERT INTO user (id, name, email, emailVerified, ...)
      VALUES (uuid(), 'John Doe', 'user@example.com', false, ...)
   
   b. 加密密码（使用 bcrypt）
   
   c. 插入 account 表：
      INSERT INTO account (id, accountId, providerId, userId, password, ...)
      VALUES (uuid(), 'user@example.com', 'credential', <user_id>, <hashed_password>, ...)
   ↓
4. 自动创建会话（登录）：
   a. 生成 session token
   b. 插入 session 表：
      INSERT INTO session (id, token, userId, expiresAt, ...)
      VALUES (uuid(), <token>, <user_id>, <expires_at>, ...)
   ↓
5. 返回成功响应，设置 session cookie
```

### 2. 登录流程（Sign In）

```typescript
// 前端调用
authClient.signIn.email({
  email: "user@example.com",
  password: "password123"
})
```

**数据库操作流程：**

```
1. 前端发送 POST 请求到 /api/auth/sign-in
   ↓
2. Better Auth 处理请求：
   a. 查询 user 表：
      SELECT * FROM user WHERE email = 'user@example.com'
      - 如果不存在 → 返回错误 "邮箱或密码错误"
   ↓
3. 如果用户存在，查询 account 表：
   SELECT * FROM account 
   WHERE userId = <user_id> AND providerId = 'credential'
   ↓
4. 验证密码：
   a. 从 account 表获取加密后的密码
   b. 使用 bcrypt.compare() 比较输入的密码和存储的密码
   c. 如果不匹配 → 返回错误 "邮箱或密码错误"
   ↓
5. 如果密码正确，创建会话：
   a. 生成 session token
   b. 插入 session 表：
      INSERT INTO session (id, token, userId, expiresAt, ipAddress, userAgent, ...)
      VALUES (uuid(), <token>, <user_id>, <expires_at>, <ip>, <ua>, ...)
   ↓
6. 返回成功响应，设置 session cookie
```

### 3. 登出流程（Sign Out）

```typescript
// 前端调用
authClient.signOut()
```

**数据库操作流程：**

```
1. 前端发送 POST 请求到 /api/auth/sign-out
   ↓
2. Better Auth 处理请求：
   a. 从 cookie 中获取 session token
   b. 查询 session 表：
      SELECT * FROM session WHERE token = <session_token>
   ↓
3. 如果会话存在，删除会话：
   DELETE FROM session WHERE token = <session_token>
   ↓
4. 清除 session cookie
   ↓
5. 返回成功响应
```

### 4. 会话验证流程（每次请求）

```
1. 用户访问受保护的路由
   ↓
2. Better Auth 中间件拦截请求：
   a. 从 cookie 中获取 session token
   b. 查询 session 表：
      SELECT * FROM session WHERE token = <session_token>
   ↓
3. 验证会话：
   a. 检查会话是否存在
   b. 检查 expiresAt 是否过期
      - 如果过期 → 删除会话，返回未认证
   ↓
4. 如果会话有效：
   a. 查询 user 表获取用户信息：
      SELECT * FROM user WHERE id = <user_id>
   b. 将用户信息附加到请求对象
   ↓
5. 继续处理请求
```

---

## 🔍 实际数据库查询示例

### 注册时的查询

```sql
-- 1. 检查邮箱是否已存在
SELECT id, email FROM "user" WHERE email = 'user@example.com';

-- 2. 如果不存在，插入用户
INSERT INTO "user" (id, name, email, email_verified, created_at, updated_at)
VALUES ('user-uuid', 'John Doe', 'user@example.com', false, NOW(), NOW());

-- 3. 插入账户凭证（密码已加密）
INSERT INTO "account" (id, account_id, provider_id, user_id, password, created_at, updated_at)
VALUES ('account-uuid', 'user@example.com', 'credential', 'user-uuid', '$2b$10$...', NOW(), NOW());

-- 4. 创建会话
INSERT INTO "session" (id, token, user_id, expires_at, created_at, updated_at)
VALUES ('session-uuid', 'session-token', 'user-uuid', NOW() + INTERVAL '7 days', NOW(), NOW());
```

### 登录时的查询

```sql
-- 1. 查询用户
SELECT id, name, email FROM "user" WHERE email = 'user@example.com';

-- 2. 查询账户凭证
SELECT id, password, user_id FROM "account" 
WHERE user_id = 'user-uuid' AND provider_id = 'credential';

-- 3. 验证密码（在应用层使用 bcrypt.compare()）

-- 4. 创建新会话
INSERT INTO "session" (id, token, user_id, expires_at, ip_address, user_agent, created_at, updated_at)
VALUES ('session-uuid', 'session-token', 'user-uuid', NOW() + INTERVAL '7 days', '127.0.0.1', 'Mozilla/5.0...', NOW(), NOW());
```

### 登出时的查询

```sql
-- 删除会话
DELETE FROM "session" WHERE token = 'session-token';
```

### 会话验证时的查询

```sql
-- 1. 查询会话
SELECT id, token, user_id, expires_at FROM "session" 
WHERE token = 'session-token';

-- 2. 如果会话有效，查询用户信息
SELECT id, name, email, email_verified FROM "user" WHERE id = 'user-uuid';
```

---

## 🛠️ Better Auth 的工作原理

### 配置 (`src/lib/auth.tsx`)

```typescript
export const auth = betterAuth({
  // 使用 Drizzle Adapter 连接 PostgreSQL
  database: drizzleAdapter(db, {
    provider: "pg", // PostgreSQL
  }),
  
  // 启用邮箱密码认证
  emailAndPassword: { 
    enabled: true, 
    requireEmailVerification: false,
  }, 
  
  // 会话配置
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 天过期
    updateAge: 60 * 60 * 24,     // 1 天更新一次
  },
});
```

### API 路由 (`src/app/api/auth/[...all]/route.ts`)

```typescript
// Better Auth 自动处理所有认证相关的路由：
// POST /api/auth/sign-up    - 注册
// POST /api/auth/sign-in    - 登录
// POST /api/auth/sign-out   - 登出
// GET  /api/auth/session    - 获取当前会话
// ... 等等

export const { POST, GET } = toNextJsHandler(auth);
```

---

## ✅ 总结

**是的，登录登出完全通过数据库查询实现！**

1. **注册**：在 `user` 和 `account` 表中插入数据
2. **登录**：查询 `user` 和 `account` 表验证密码，创建 `session` 记录
3. **登出**：删除 `session` 表中的记录
4. **会话验证**：每次请求都查询 `session` 表验证用户身份

**Better Auth 框架的优势：**
- ✅ 自动处理所有数据库操作
- ✅ 自动加密密码（bcrypt）
- ✅ 自动管理会话
- ✅ 提供类型安全的 API
- ✅ 支持多种认证方式（邮箱密码、OAuth 等）

**不需要手动写 SQL 查询**，Better Auth 会通过 Drizzle ORM 自动生成和执行所有数据库操作。
