# Release Notes 记录规范

- 目录：`md/releases/`
- 命名：`YYYY-MM-DD-<branch>-release-notes.md`
- 每次**push 到远端分支**后，必须新增一份记录

## 建议结构（尽量详细）

1. 基本信息
   - 发布日期（精确到日）
   - 分支 / 远端
   - 推送范围（from..to）
   - 发布人（可选）
2. Commit 明细
   - commit hash
   - 类型（feat/fix/chore/docs）
   - 标题
   - 影响文件列表
3. 功能说明（按模块）
   - 背景问题 / 目标
   - 方案说明（前后变化）
   - 接口变更（入参/出参/错误码）如果有
   - UI 变更（交互路径）如果有
4. 风险与兼容性
   - 潜在风险
   - 回滚方式（最小回滚单元）
5. 验证记录
   - 执行过的命令
   - 测试范围与结果
   - 未覆盖项（如有）
6. 后续事项
   - 待补测试 / 待优化 / 待监控项

## 模板（可复制）

```md
# Release Notes - <branch>

- 发布日期：YYYY-MM-DD
- 分支：`<branch>`
- 远端：`origin/<branch>`
- 推送范围：`<from>..<to>`

## Commit 列表

1. `<hash>` <type>: <message>
   - files: `a.ts`, `b.tsx`

## 模块变更

### <模块名>
- 背景：
- 目标：
- 改动：
- 影响：

## 风险与回滚
- 风险：
- 回滚：

## 验证记录
- `pnpm exec tsc --noEmit --incremental false`
- 结果：通过/失败（说明）

## 后续事项
- [ ] xxx
```
