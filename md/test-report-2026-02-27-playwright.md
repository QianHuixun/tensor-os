# Playwright 测试报告（2026-02-27）

## 执行信息

- 项目路径：`/home/junxun/tensor-os`
- 执行时间：`2026-02-27T14:15:49+0800`
- 主命令：`npx playwright test`
- 明细命令：`npx playwright test --workers=1 --reporter=json`

## 结果总览

- 总用例：**11**
- 通过：**11**
- 失败：**0**
- 跳过：**0**
- 总耗时：**68.1s**
- 项目：**chromium-strict**

## 用例明细（按耗时降序）

| 状态 | 耗时 | 用例 | 位置 | 项目 |
| --- | ---: | --- | --- | --- |
| passed | 9.17s | 头像设置流程可用 | `regression.spec.ts:74` | chromium-strict |
| passed | 7.07s | 收藏功能 — 删除部分收藏后剩余收藏不受影响 | `favorites.spec.ts:121` | chromium-strict |
| passed | 6.76s | 收藏功能 — 页面导航后收藏状态保持 | `favorites.spec.ts:100` | chromium-strict |
| passed | 6.63s | 收藏功能 — 添加收藏后侧边栏显示，取消后恢复暂无收藏 | `favorites.spec.ts:37` | chromium-strict |
| passed | 6.31s | 登录流程可用 | `regression.spec.ts:37` | chromium-strict |
| passed | 6.22s | 头像设置真实链路可用（上传后右上角显示头像） | `avatar.integration.spec.ts:11` | chromium-strict |
| passed | 5.60s | 数据集模块基础功能可用 | `regression.spec.ts:132` | chromium-strict |
| passed | 4.40s | 收藏功能 — 从我的收藏区域取消收藏 | `favorites.spec.ts:81` | chromium-strict |
| passed | 4.39s | 收藏功能 — 可同时收藏多个菜单项 | `favorites.spec.ts:62` | chromium-strict |
| passed | 3.98s | 模型仓库模块核心流程可用 | `regression.spec.ts:108` | chromium-strict |
| passed | 3.93s | 模型调优模块 — 创建调优任务按钮可跳转到创建页 | `regression.spec.ts:165` | chromium-strict |

## 产物

- HTML 报告：`playwright-report/index.html`
- JSON 报告：`/tmp/playwright-report-2026-02-27.json`
- 最后运行状态：`test-results/.last-run.json`

## 备注

- 运行日志出现 `NO_COLOR` warning，不影响测试结果。
- 登录相关用例中的 `Invalid password` 日志来自错误密码分支校验，属预期行为。
