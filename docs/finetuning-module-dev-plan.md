# 模型调优模块需求理解与开发计划

## 1. 文档目的

本文档用于沉淀 Tensor OS 模型调优模块的需求理解、现状判断、技术设计和分阶段开发计划。

模型调优模块不应只是一个表单页面，而应成为连接模型仓库、数据集版本、训练任务、模型产物、模型评测和在线推理的训练控制台。

## 2. 当前项目现状

### 2.1 已具备的基础能力

项目当前已经具备以下可复用能力：

- 模型仓库管理：模型上传、公共链接迁移、模型列表、模型详情、文件浏览与下载。
- 数据集管理：数据集创建、版本管理、详情预览、版本删除和数据集删除。
- 工作台导航：侧边栏已有“模型调优”“模型仓库”“模型评测”等入口。
- 前端状态管理：模型、数据集、数据集版本已按业务域拆分 Zustand store。
- 内部 API 请求层：`apiClient` 已用于访问 Next.js API Route。
- 数据持久化：PostgreSQL + Drizzle ORM 已承载模型仓库、数据集和数据集版本元数据。

### 2.2 模型调优模块现状

当前调优模块已经有前端骨架：

- 调优列表页：`src/app/workbench/customization/finetuning/page.tsx`
- 创建调优任务页：`src/app/workbench/customization/finetuning/create-tunwork/page.tsx`
- 数据集版本选择器：`src/app/workbench/customization/finetuning/create-tunwork/components/DatasetVersionSelector.tsx`
- 调优类型定义：`src/lib/types/finetuning.ts`

但目前核心链路仍未闭合：

- 创建页提交逻辑只是 `console.log`，没有调用后端接口。
- 列表页任务数据为空数组占位，没有真实任务查询。
- 训练集和验证集选择结果没有并入最终创建 payload。
- 数据库 schema 里还没有调优任务表。
- 没有调优任务 API、任务 store、任务详情页、日志和状态流转。
- 没有训练执行适配层，无法对接真实训练引擎。
- 训练成功后还没有把产物写回模型仓库。

## 3. 核心需求理解

模型调优模块的业务闭环应为：

1. 用户从模型仓库选择基础模型。
2. 用户从数据集管理中选择训练集版本。
3. 用户配置训练方式、训练方法和训练参数。
4. 用户配置验证集，支持自动切分或手动选择验证集版本。
5. 用户提交调优任务。
6. 系统保存任务快照，并提交给训练执行层。
7. 用户在任务列表和详情页查看训练状态、进度、日志、指标和失败原因。
8. 训练成功后生成模型产物。
9. 模型产物进入模型仓库。
10. 用户可继续进行模型评测、在线推理或再次增量调优。

因此，该模块应拆为两层：

- 控制面：由当前 Next.js 应用负责，包括任务创建、校验、落库、查询、状态展示、取消、重试、导出和产物登记。
- 执行面：由训练 Runner 负责，包括拉取模型和数据、执行 SFT/LoRA/全参训练、产出 checkpoint、日志、指标和最终模型。

## 4. MVP 范围

第一阶段建议优先实现“可用的训练任务控制面”，真实训练引擎可以通过 mock runner 或 adapter 占位接入。

MVP 必须完成：

- 调优任务数据表。
- 调优任务 API。
- 调优任务 Zustand store。
- 创建任务真实提交。
- 列表页真实展示。
- 任务详情页。
- mock runner 状态流转。
- 训练成功后写入模型仓库的最小闭环。
- Playwright 回归测试覆盖创建和列表展示。

MVP 暂不强制完成：

- 真实大模型训练。
- 多机多卡调度。
- GPU 资源池管理。
- checkpoint 文件真实上传。
- 指标曲线的复杂可视化。
- 队列优先级和资源配额。

## 5. 数据模型设计

### 5.1 新增表：fine_tuning_tasks

建议新增 `fine_tuning_tasks` 表，用于保存调优任务主记录。

核心字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | text | 任务 ID |
| name | text | 任务名称 |
| status | text | pending / queued / running / succeeded / failed / canceled |
| training_type | text | 当前只支持 sft |
| model_source | text | preset / custom，当前主要为 custom |
| base_model_id | text | 基础模型 ID |
| base_model_snapshot | jsonb | 提交时的基础模型快照 |
| training_method | text | efficient / full |
| parameters | jsonb | 训练参数 |
| training_datasets | jsonb | 训练集版本快照 |
| validation_set_type | text | auto / manual |
| validation_split_percent | integer | 自动切分比例 |
| validation_datasets | jsonb | 手动验证集版本快照 |
| output_model_name | text | 训练产物模型名称 |
| artifact_model_id | text | 成功后写入模型仓库的模型 ID |
| progress | integer | 训练进度 0-100 |
| runner_type | text | mock / local / docker / k8s / external |
| runner_job_id | text | 执行层任务 ID |
| error_message | text | 失败原因 |
| created_by | text | 创建人 |
| created_at | timestamp | 创建时间 |
| updated_at | timestamp | 更新时间 |
| started_at | timestamp | 开始时间 |
| finished_at | timestamp | 结束时间 |

### 5.2 新增表：fine_tuning_logs

建议新增 `fine_tuning_logs` 表，用于保存训练日志和事件。

核心字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | text | 日志 ID |
| task_id | text | 任务 ID |
| level | text | info / warn / error |
| message | text | 日志内容 |
| payload | jsonb | 附加结构化信息 |
| created_at | timestamp | 创建时间 |

### 5.3 后续可选表：fine_tuning_checkpoints

后续接真实训练后，可新增 checkpoint 表：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | text | checkpoint ID |
| task_id | text | 任务 ID |
| name | text | checkpoint 名称 |
| step | integer | 训练 step |
| epoch | integer | epoch |
| file_key | text | 产物文件 key |
| metrics | jsonb | 指标快照 |
| created_at | timestamp | 创建时间 |

## 6. API 设计

建议新增以下 API：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/finetuning/tasks` | 查询任务列表 |
| POST | `/api/finetuning/tasks` | 创建调优任务 |
| GET | `/api/finetuning/tasks/[taskId]` | 查询任务详情 |
| PATCH | `/api/finetuning/tasks/[taskId]` | 更新任务状态或元数据 |
| DELETE | `/api/finetuning/tasks/[taskId]` | 删除任务 |
| POST | `/api/finetuning/tasks/[taskId]/cancel` | 取消任务 |
| POST | `/api/finetuning/tasks/[taskId]/retry` | 重试任务 |
| GET | `/api/finetuning/tasks/[taskId]/logs` | 查询训练日志 |
| POST | `/api/finetuning/tasks/[taskId]/export-model` | 将产物登记到模型仓库 |

注意事项：

- 调优任务不能沿用当前模型和数据集的“整表替换式 PUT”模式。
- 创建任务必须在服务端重新校验基础模型和数据集版本是否存在。
- 创建任务时要保存基础模型、训练集、验证集的快照，避免后续资产被修改导致任务不可复现。
- 涉及创建、取消、删除等写操作时应校验登录态和创建者权限。

## 7. 前端设计

### 7.1 创建调优任务页

改造文件：

- `src/app/workbench/customization/finetuning/create-tunwork/page.tsx`
- `src/app/workbench/customization/finetuning/create-tunwork/components/DatasetVersionSelector.tsx`

必须补齐：

- 任务名称必填，最长 50 字。
- 基础模型必选。
- 训练集至少选择一个数据集版本。
- 自动验证集时，验证比例范围建议为 1-50。
- 手动验证集时，验证集至少选择一个数据集版本。
- 输出模型名称必填，最长 50 字。
- 提交时把 `trainingSelected` 和 `validationSelected` 合入 payload。
- 提交按钮支持 loading、disabled 和错误提示。
- 创建成功后跳转到任务详情页或任务列表页。

建议提交 payload：

```ts
type CreateFineTuningTaskPayload = {
  taskName: string
  trainingType: "sft"
  modelSource: "custom"
  selectedModelId: string
  trainingMethod: "efficient" | "full"
  parameters: TrainingParameters
  trainingDatasets: SelectedDatasetVersion[]
  validationSetType: "auto" | "manual"
  validationSplitPercent?: number
  validationDatasets?: SelectedDatasetVersion[]
  outputModelName: string
}
```

### 7.2 调优任务列表页

改造文件：

- `src/app/workbench/customization/finetuning/page.tsx`

必须补齐：

- 从真实 API 拉取任务列表。
- 支持搜索任务名、任务 ID、基础模型和输出模型。
- 支持状态筛选。
- 支持“全部 / 我创建的”。
- 支持刷新。
- running / queued 状态定时轮询。
- 操作入口：查看详情、取消、重试、删除、导出模型。

建议表格列：

- 状态 / 任务
- 训练进度
- 模型产物
- 基础模型
- 训练方法
- 训练集
- 创建时间 / 运行时长
- 创建人
- 操作

### 7.3 任务详情页

新增页面：

- `src/app/workbench/customization/finetuning/[taskId]/page.tsx`

建议包含：

- 任务基本信息。
- 基础模型快照。
- 训练集和验证集快照。
- 训练参数。
- 状态和进度。
- 训练日志。
- 指标区域：loss、eval_loss、learning_rate。
- checkpoint 区域。
- 失败原因。
- 成功后的模型产物入口。

## 8. Store 与 Service 设计

### 8.1 新增服务

新增文件：

- `src/services/finetuning.ts`

建议方法：

```ts
export async function getFineTuningTasks(): Promise<FineTuningTask[]>
export async function createFineTuningTask(payload: CreateFineTuningTaskPayload): Promise<FineTuningTask>
export async function getFineTuningTask(taskId: string): Promise<FineTuningTask>
export async function cancelFineTuningTask(taskId: string): Promise<FineTuningTask>
export async function retryFineTuningTask(taskId: string): Promise<FineTuningTask>
export async function deleteFineTuningTask(taskId: string): Promise<void>
export async function getFineTuningLogs(taskId: string): Promise<FineTuningLog[]>
```

### 8.2 新增 Store

新增文件：

- `src/lib/stores/finetuning/finetuning.store.ts`

建议状态：

- `tasks`
- `selectedTask`
- `logs`
- `isLoading`
- `isSubmitting`
- `error`

建议动作：

- `fetchTasks`
- `createTask`
- `fetchTask`
- `fetchLogs`
- `cancelTask`
- `retryTask`
- `deleteTask`
- `reset`

## 9. Runner Adapter 设计

为了避免前端和具体训练平台耦合，建议先定义训练执行适配接口。

```ts
export interface TrainingRunner {
  submit(task: FineTuningTask): Promise<{ runnerJobId: string }>
  getStatus(runnerJobId: string): Promise<RunnerStatus>
  cancel(runnerJobId: string): Promise<void>
}
```

第一阶段建议实现：

- `mockRunner`：用于打通 UI、API、数据库和状态流转。

后续可扩展：

- `localRunner`：本机脚本训练。
- `dockerRunner`：Docker 容器训练。
- `k8sRunner`：Kubernetes Job 训练。
- `externalRunner`：第三方训练平台。

## 10. 与模型仓库的关系

训练成功后需要把产物写入模型仓库。

建议模型仓库新增或扩展字段：

- `source`: 增加 `fine-tuning`。
- `baseModel`: 保存基础模型名称。
- `status`: 保存 `调优完成` 或 `已上传`。
- `fineTuningTaskId`: 关联调优任务 ID。
- `metadata`: 可选 JSONB，保存训练参数、数据集版本和指标摘要。

模型仓库中应能区分：

- 手动上传模型。
- 公共链接迁移模型。
- 调优产物模型。

## 11. 状态流转

建议任务状态机：

```text
pending -> queued -> running -> succeeded
pending -> queued -> running -> failed
pending -> queued -> canceled
running -> canceled
failed -> queued
```

状态说明：

- `pending`：任务已创建，尚未提交给执行层。
- `queued`：已提交给执行层，等待资源。
- `running`：训练中。
- `succeeded`：训练成功。
- `failed`：训练失败。
- `canceled`：用户取消。

## 12. 分阶段开发计划

### M1：任务数据模型和 API

目标：

- 新增 Drizzle schema 和迁移。
- 新增任务 API。
- 新增日志 API。
- 服务端完成基础校验。

交付：

- `fine_tuning_tasks` 表。
- `fine_tuning_logs` 表。
- `/api/finetuning/tasks` 系列接口。

验收：

- 可通过 API 创建任务。
- 可通过 API 查询任务列表和详情。
- 创建时能保存模型和数据集版本快照。

### M2：创建页真实提交

目标：

- 创建页接入真实 API。
- 补齐前端表单校验。
- 提交成功后跳转。

交付：

- 创建页可真实创建任务。
- 表单错误能清晰提示。

验收：

- 不选择模型不能提交。
- 不选择训练集不能提交。
- 创建成功后列表或详情页能看到任务。

### M3：列表页真实展示

目标：

- 列表页接入任务 API。
- 支持搜索、刷新、状态筛选。
- 支持任务操作入口。

交付：

- 调优列表页显示真实任务。
- running / queued 状态可轮询刷新。

验收：

- API 中存在任务时，页面表格能展示。
- 搜索和筛选能正确工作。

### M4：任务详情页

目标：

- 新增任务详情页。
- 展示配置快照、进度、日志和错误原因。

交付：

- `/workbench/customization/finetuning/[taskId]`

验收：

- 从列表点击任务能进入详情页。
- 详情页能展示创建时保存的完整任务快照。

### M5：mock runner 生命周期

目标：

- 定义 runner adapter。
- 实现 mock runner。
- 创建任务后自动模拟状态流转。

交付：

- mock runner。
- 任务状态可从 queued 到 running，再到 succeeded 或 failed。

验收：

- 创建任务后，列表和详情页状态会变化。
- 成功任务能产生模拟产物信息。

### M6：模型产物入库

目标：

- 训练成功后写入模型仓库。
- 调优任务关联模型产物。

交付：

- 模型仓库出现调优产物模型。
- 调优详情页可跳转模型仓库详情。

验收：

- succeeded 任务有 `artifactModelId`。
- 模型仓库列表可看到输出模型名称。

### M7：真实训练引擎接入

目标：

- 将 mock runner 替换或扩展为真实 runner。
- 支持日志、指标、checkpoint。

交付：

- local / docker / k8s / external runner 中至少一种。

验收：

- 能基于真实模型和数据集提交训练。
- 训练日志和指标能回传到详情页。
- 成功后模型产物真实可用。

## 13. 测试计划

### 13.1 API 测试

覆盖：

- 创建任务成功。
- 缺少任务名失败。
- 缺少基础模型失败。
- 缺少训练集失败。
- 验证集配置非法失败。
- 查询任务列表。
- 查询任务详情。
- 取消任务。
- 重试任务。

### 13.2 Playwright E2E

建议新增：

- 从模型仓库选择模型，创建调优任务。
- 从数据集版本选择器选择训练集。
- 自动切分验证集创建任务。
- 手动验证集创建任务。
- 创建成功后列表展示任务。
- 点击任务进入详情页。
- mock runner 成功后模型仓库出现产物。

### 13.3 回归测试

保留并扩展已有回归：

- 创建调优任务按钮可跳转到创建页。
- SFT 卡片交互正常。
- 任务名称计数正常。

## 14. 风险与注意事项

### 14.1 权限风险

当前部分资产 API 尚未统一做鉴权。调优任务属于用户资产，写操作必须校验登录态和创建者权限。

### 14.2 数据快照风险

调优任务必须保存模型和数据集版本快照，不能只保存 ID。否则后续模型或数据集被删除、覆盖或更新后，历史任务不可复现。

### 14.3 并发风险

调优任务不适合使用整表替换式写入。必须按任务做增量插入、更新和删除。

### 14.4 训练执行风险

真实训练通常是长任务，不能由普通 HTTP 请求同步等待完成。必须通过 runner job、队列或后台任务机制承载。

### 14.5 文件安全风险

训练执行层读取模型和数据文件时，需要避免把 S3、Gitea 等高权限凭据暴露到前端。

## 15. 建议优先级

优先级从高到低：

1. 任务表和 API。
2. 创建页真实提交。
3. 列表页真实展示。
4. 详情页和日志。
5. mock runner。
6. 产物写入模型仓库。
7. 真实训练 runner。
8. checkpoint、指标曲线、资源调度和队列管理。

## 16. 结论

模型调优模块的正确开发路径是先打通训练任务控制面，再接真实训练执行面。

这样可以最大化复用当前项目已有的模型仓库、数据集版本、工作台导航、API 请求层和 Drizzle 数据层，同时避免把具体训练平台硬编码进页面。

第一版应以“可创建、可追踪、可查询、可导出”的任务闭环为目标。真实训练执行可以通过 runner adapter 演进接入，后续再扩展日志、指标、checkpoint、资源调度和多训练后端支持。
