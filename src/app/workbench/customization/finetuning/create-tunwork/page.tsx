"use client"

import { useRouter } from "next/navigation"
import { ArrowLeft, Zap, RotateCw, Plus, ChevronDown, ChevronUp, SlidersHorizontal, Search, ChevronRight } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/src/components/ui/card"
import { Input } from "@/src/components/ui/input"
import {
    Field,
    FieldDescription,
    FieldGroup,
    FieldLabel,
} from "@/src/components/ui/field"
import type {
    CreateTrainingTaskForm,
    TrainingMethod,
    TrainingParameters,
    ValidationSetType,
} from "@/src/lib/types/finetuning"
import { useState, useEffect, useRef } from "react"
import { useModelStore } from "@/src/lib/stores/model/model.store"
import { useDatasetStore } from "@/src/lib/stores/dataset/dataset.store"
import { useDatasetVersionStore } from "@/src/lib/stores/dataset/dataset-version.store"
import type { Dataset, DatasetVersion } from "@/src/lib/types"


const TASK_NAME_MAX_LENGTH = 50
const MODEL_NAME_MAX_LENGTH = 50

const TRAINING_METHOD_OPTIONS: Array<{
    key: TrainingMethod
    label: string
    description: string
}> = [
    {
        key: "efficient",
        label: "高效训练",
        description: "通过参数高效微调技术,在有限资源下完成训练,适合大多数业务场景。",
    },
    {
        key: "full",
        label: "全参训练",
        description: "对模型所有参数进行训练,需要更高算力资源,适合对效果要求极高的场景。",
    },
]

type SelectedDatasetVersion = {
    datasetId: string
    datasetName: string
    version: string
}

function DatasetVersionSelector({
    datasets,
    versions,
    selected,
    onSelectionChange,
    placeholder = "请选择",
}: {
    datasets: Dataset[]
    versions: DatasetVersion[]
    selected: SelectedDatasetVersion[]
    onSelectionChange: (items: SelectedDatasetVersion[]) => void
    placeholder?: string
}) {
    const [isOpen, setIsOpen] = useState(false)
    const [search, setSearch] = useState("")
    const [hoveredDatasetId, setHoveredDatasetId] = useState<string | null>(null)
    const containerRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false)
            }
        }
        if (isOpen) {
            document.addEventListener("mousedown", handleClickOutside)
        }
        return () => document.removeEventListener("mousedown", handleClickOutside)
    }, [isOpen])

    const filteredDatasets = datasets.filter(d =>
        d.name.toLowerCase().includes(search.toLowerCase())
    )
    const displayVersions = hoveredDatasetId
        ? versions.filter(v => v.datasetId === hoveredDatasetId)
        : []
    const hoveredDataset = datasets.find(d => d.id === hoveredDatasetId) ?? null

    const isVersionSelected = (datasetId: string, version: string) =>
        selected.some(s => s.datasetId === datasetId && s.version === version)

    const getDatasetVersionCount = (datasetId: string) =>
        versions.filter(v => v.datasetId === datasetId).length

    const getDatasetSelectedCount = (datasetId: string) =>
        selected.filter(s => s.datasetId === datasetId).length

    const isDatasetFullySelected = (datasetId: string) => {
        const total = getDatasetVersionCount(datasetId)
        return total > 0 && getDatasetSelectedCount(datasetId) === total
    }

    const isDatasetPartiallySelected = (datasetId: string) => {
        const count = getDatasetSelectedCount(datasetId)
        return count > 0 && !isDatasetFullySelected(datasetId)
    }

    const toggleVersion = (datasetId: string, datasetName: string, version: string) => {
        if (isVersionSelected(datasetId, version)) {
            onSelectionChange(selected.filter(s => !(s.datasetId === datasetId && s.version === version)))
        } else {
            onSelectionChange([...selected, { datasetId, datasetName, version }])
        }
    }

    const toggleDataset = (dataset: Dataset) => {
        const datasetVersions = versions.filter(v => v.datasetId === dataset.id)
        if (datasetVersions.length === 0) return
        if (isDatasetFullySelected(dataset.id)) {
            onSelectionChange(selected.filter(s => s.datasetId !== dataset.id))
        } else {
            const existingVersions = new Set(
                selected.filter(s => s.datasetId === dataset.id).map(s => s.version)
            )
            const toAdd = datasetVersions
                .filter(v => !existingVersions.has(v.version))
                .map(v => ({ datasetId: dataset.id, datasetName: dataset.name, version: v.version }))
            onSelectionChange([...selected, ...toAdd])
        }
    }

    const displayText = selected.map(s => `${s.datasetName}(${s.version})`).join(", ")

    return (
        <div className="relative" ref={containerRef}>
            <Input
                placeholder={placeholder}
                value={displayText}
                readOnly
                className="cursor-pointer"
                onClick={() => setIsOpen(prev => !prev)}
            />
            {isOpen && (
                <div className="absolute left-0 top-full mt-1 z-20 w-full rounded-md border bg-white shadow-lg">
                    <div className="flex items-center gap-2 border-b px-3 py-2">
                        <Search className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <input
                            type="text"
                            placeholder="搜索数据集"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="flex-1 text-sm outline-none bg-transparent placeholder:text-muted-foreground"
                        />
                    </div>
                    <div className="flex" style={{ minHeight: "180px", maxHeight: "260px" }}>
                        <div className="w-1/2 overflow-y-auto border-r">
                            {filteredDatasets.length === 0 ? (
                                <div className="px-4 py-3 text-sm text-muted-foreground">暂无数据集</div>
                            ) : (
                                filteredDatasets.map(dataset => (
                                    <div
                                        key={dataset.id}
                                        onMouseEnter={() => setHoveredDatasetId(dataset.id)}
                                        className={[
                                            "flex items-center gap-2 px-3 py-2 cursor-pointer hover:bg-muted/30 transition-colors",
                                            hoveredDatasetId === dataset.id ? "bg-muted/20" : "",
                                        ].join(" ")}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={isDatasetFullySelected(dataset.id)}
                                            ref={(el) => { if (el) el.indeterminate = isDatasetPartiallySelected(dataset.id) }}
                                            onChange={() => toggleDataset(dataset)}
                                            onClick={e => e.stopPropagation()}
                                            className="h-4 w-4 accent-primary flex-shrink-0"
                                        />
                                        <span className="flex-1 text-sm truncate">{dataset.name}</span>
                                        <ChevronRight className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                                    </div>
                                ))
                            )}
                        </div>
                        <div className="w-1/2 overflow-y-auto">
                            {hoveredDatasetId === null ? (
                                <div className="px-4 py-3 text-xs text-muted-foreground">悬停数据集查看版本</div>
                            ) : displayVersions.length === 0 ? (
                                <div className="px-4 py-3 text-sm text-muted-foreground">暂无版本</div>
                            ) : (
                                displayVersions.map(ver => (
                                    <div
                                        key={ver.version}
                                        className="flex items-center gap-2 px-3 py-2 cursor-pointer hover:bg-muted/30 transition-colors"
                                        onClick={() => toggleVersion(ver.datasetId, hoveredDataset?.name ?? "", ver.version)}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={isVersionSelected(ver.datasetId, ver.version)}
                                            onChange={() => {}}
                                            className="h-4 w-4 accent-primary flex-shrink-0"
                                        />
                                        <span className="text-sm">
                                            {ver.version}
                                            {hoveredDataset?.dataVolume != null
                                                ? ` (数据量: ${hoveredDataset.dataVolume})`
                                                : ""}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

type ParameterFieldConfig = {
    key: keyof TrainingParameters
    label: string
    description: string
    editable: boolean
    inputType?: "number" | "text" | "select"
    range?: string
    min?: number
    max?: number
    step?: number
    selectOptions?: string[]
    onlyForEfficient?: boolean
}

const PARAMETER_FIELD_CONFIGS: ParameterFieldConfig[] = [
    {
        key: "batch_size",
        label: "batch_size",
        description: "批次大小，代表模型训练过程中，模型更新模型参数的数据步数",
        editable: true,
        inputType: "number",
        range: "[8,2048], step:8",
        min: 8,
        max: 2048,
        step: 8,
    },
    {
        key: "learning_rate",
        label: "learning_rate",
        description: "学习率，代表每次更新数据的增量参数权重，学习率数值越大训练越快但可能不稳定",
        editable: true,
        inputType: "text",
    },
    {
        key: "n_epochs",
        label: "n_epochs",
        description: "循环次数，代表模型训练过程中模型学习数据集的次数，可理解为学习轮数",
        editable: true,
        inputType: "number",
        range: "[1,200], step:1",
        min: 1,
        max: 200,
        step: 1,
    },
    {
        key: "eval_steps",
        label: "eval_steps",
        description: "验证步数，训练阶段针对模型的验证间隔步长，用于阶段性评估模型效果",
        editable: true,
        inputType: "number",
        range: "[1,2147483647]",
        min: 1,
        max: 2147483647,
        step: 1,
    },
    {
        key: "lora_alpha",
        label: "lora_alpha",
        description: "LoRa 阿尔法，LoRa 训练中的缩放系数，用于调整初始化训练权重比例",
        editable: false,
        onlyForEfficient: true,
    },
    {
        key: "lora_dropout",
        label: "lora_dropout",
        description: "LoRa 丢弃率，配置训练过程中随机丢弃或忽略神经元的比率，防止过拟合",
        editable: false,
        onlyForEfficient: true,
    },
    {
        key: "lora_rank",
        label: "lora_rank",
        description: "LoRa 秩值，LoRa 训练中的秩大小，影响 LoRa 训练中自身数据矩阵的大小",
        editable: false,
        onlyForEfficient: true,
    },
    {
        key: "lr_scheduler_type",
        label: "lr_scheduler_type",
        description: "学习率调整策略，选择不同的学习率策略，动态地改变模型在训练中的学习率",
        editable: true,
        inputType: "select",
        selectOptions: ["linear", "cosine", "cosine_with_restarts", "polynomial", "constant", "constant_with_warmup"],
    },
    {
        key: "max_length",
        label: "max_length",
        description: "序列长度，单个训练数据样本的最大长度，超出配置长度将丢弃",
        editable: true,
        inputType: "number",
        range: "[500,131072]",
        min: 500,
        max: 131072,
        step: 1,
    },
]

const DEFAULT_TRAINING_FORM: CreateTrainingTaskForm = {
    taskName: "",
    trainingType: "sft",
    modelSource: "custom",
    selectedModel: "",
    trainingMethod: "efficient",
    parameters: {
        batch_size: 4,
        learning_rate: "1e-4",
        n_epochs: 3,
        eval_steps: 100,
        lora_alpha: 16,
        lora_dropout: 0.1,
        lora_rank: 8,
        lr_scheduler_type: "cosine",
        max_length: 1024,
    },
    trainingDataset: "",
    validationSetType: "auto",
    validationSplitPercent: 10,
    validationDataset: "",
    modelName: "",
    exportLimit: 1,
    checkpointIntervalType: "epoch",
    checkpointInterval: 1,
}


export default function CreateTunworkPage() {
    const router = useRouter()
    const [formState, setFormState] = useState<CreateTrainingTaskForm>(DEFAULT_TRAINING_FORM)
    const [isSftActive, setIsSftActive] = useState(true)
    const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false)
    const [isParamConfigExpanded, setIsParamConfigExpanded] = useState(true)
    const [trainingSelected, setTrainingSelected] = useState<SelectedDatasetVersion[]>([])
    const [validationSelected, setValidationSelected] = useState<SelectedDatasetVersion[]>([])
    const modelDropdownRef = useRef<HTMLDivElement>(null)

    const { models, fetchModels } = useModelStore()
    const { datasets, fetchDatasets } = useDatasetStore()
    const { versions, fetchVersions } = useDatasetVersionStore()

    useEffect(() => {
        fetchModels()
        fetchDatasets()
        fetchVersions()
    }, [fetchModels, fetchDatasets, fetchVersions])

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (modelDropdownRef.current && !modelDropdownRef.current.contains(event.target as Node)) {
                setIsModelDropdownOpen(false)
            }
        }
        if (isModelDropdownOpen) {
            document.addEventListener("mousedown", handleClickOutside)
        }
        return () => {
            document.removeEventListener("mousedown", handleClickOutside)
        }
    }, [isModelDropdownOpen])

    const handleChange = (field: keyof CreateTrainingTaskForm, value: string | number) => {
        setFormState((prev) => ({
            ...prev,
            [field]: value,
        }))
    }

    const handleTaskNameChange = (value: string) => {
        const limitedValue = value.slice(0, TASK_NAME_MAX_LENGTH)
        handleChange("taskName", limitedValue)
    }

    const handleToggleSft = () => {
        setIsSftActive((prev) => !prev)
    }

    const handleTrainingMethodChange = (method: TrainingMethod) => {
        setFormState((prev) => ({
            ...prev,
            trainingMethod: method,
        }))
    }

    const handleValidationTypeChange = (type: ValidationSetType) => {
        setFormState((prev) => ({
            ...prev,
            validationSetType: type,
        }))
    }

    const handleValidationSplitPercentChange = (value: string) => {
        const numeric = Number(value.replace(/[^\d]/g, ""))
        if (Number.isNaN(numeric)) {
            return
        }

        const clamped = Math.max(0, Math.min(50, numeric))
        setFormState((prev) => ({
            ...prev,
            validationSplitPercent: clamped,
        }))
    }

    const handleModelNameChange = (value: string) => {
        const limitedValue = value.slice(0, MODEL_NAME_MAX_LENGTH)
        setFormState((prev) => ({
            ...prev,
            modelName: limitedValue,
        }))
    }

    const handleParameterChange = (key: keyof TrainingParameters, value: string | number) => {
        setFormState((prev) => ({
            ...prev,
            parameters: {
                ...prev.parameters,
                [key]: value,
            },
        }))
    }

    const handleResetParameters = () => {
        setFormState((prev) => ({
            ...prev,
            parameters: { ...DEFAULT_TRAINING_FORM.parameters },
        }))
    }

    const handleSubmit = () => {
        // TODO: 接入后端接口创建调优任务
        // 目前仅保留占位实现，创建成功后返回调优任务列表
        console.log("create tuning task payload", formState)
        router.push("/workbench/customization/finetuning")
    }

    return (
        <div className="space-y-6 p-6">
            {/* 顶部返回和标题区域 */}
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="rounded-full"
                        onClick={() => router.back()}
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold">创建调优任务</h1>
                        <p className="text-sm text-muted-foreground">
                            配置训练数据、基础模型与参数,创建新的精调任务
                        </p>
                    </div>
                </div>
            </div>

            <div className="space-y-6">
                {/* 基本信息 */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">基本信息</CardTitle>
                        <CardDescription className="text-xs">
                            配置本次调优任务的名称等基础信息,便于在任务列表中快速识别
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <FieldGroup>
                            <Field className="w-150">
                                <div className="flex items-center justify-between">
                                    <FieldLabel>任务名称</FieldLabel>
                                    <span className="text-xs text-muted-foreground">
                                        {formState.taskName.length} / {TASK_NAME_MAX_LENGTH}
                                    </span>
                                </div>
                                <Input
                                    placeholder="请输入任务名称"
                                    value={formState.taskName}
                                    onChange={(event) => handleTaskNameChange(event.target.value)}
                                />
                            </Field>
                        </FieldGroup>
                    </CardContent>
                </Card>

                {/* 训练配置 */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">训练配置</CardTitle>
                        <CardDescription className="text-xs">
                            选择训练方式并指定参与训练的模型
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {/* 训练方式 */}
                        <section aria-label="训练方式">
                            <h2 className="mb-3 text-sm font-medium text-foreground">训练方式</h2>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <button
                                    type="button"
                                    aria-pressed={isSftActive}
                                    onClick={handleToggleSft}
                                    className={[
                                        "flex flex-col items-start justify-between rounded-xl border p-4 text-left transition",
                                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                                        isSftActive
                                            ? "border-primary bg-primary/5 shadow-sm"
                                            : "border-border hover:border-primary/70 hover:bg-muted/40",
                                    ].join(" ")}
                                >
                                    <div className="flex items-center justify-between w-full mb-2">
                                        <div className="flex items-center gap-2">
                                            <Zap className="h-4 w-4 text-primary" />
                                            <span className="text-sm font-medium">SFT 微调训练</span>
                                        </div>
                                        {isSftActive ? (
                                            <span className="text-xs font-medium text-primary">已选中</span>
                                        ) : (
                                            <span className="text-xs text-muted-foreground">点击选择</span>
                                        )}
                                    </div>
                                    <p className="text-xs text-muted-foreground leading-relaxed">
                                        有监督微调,增强模型指令跟随的能力,提供全参数和高效训练方式,适用于大多数对话任务。
                                    </p>
                                </button>
                            </div>
                            {isSftActive && (
                                <p className="mt-3 text-xs text-primary">
                                    已选择 SFT 微调训练, 可在后续步骤中继续完善训练参数配置。
                                </p>
                            )}
                        </section>

                        {/* 模型选择 */}
                        <section aria-label="选择模型与训练方法">
                            <h2 className="mb-3 text-sm font-medium text-foreground">选择模型</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="rounded-xl border border-primary bg-primary/5 p-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-sm font-medium text-foreground">自定义模型</span>
                                        <span className="text-[11px] text-primary">
                                            当前仅支持
                                        </span>
                                    </div>
                                    <p className="text-xs text-muted-foreground leading-relaxed mb-3">
                                        从模型仓库中选择已上传或训练完成的自定义模型作为基础模型,后续将基于该模型进行 SFT 微调。
                                    </p>
                                    <div className="relative flex items-center gap-3" ref={modelDropdownRef}>
                                        <Input
                                            placeholder="请选择自定义模型"
                                            value={formState.selectedModel ?? ""}
                                            readOnly
                                            className="cursor-pointer"
                                            onClick={() => setIsModelDropdownOpen((prev) => !prev)}
                                        />
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setIsModelDropdownOpen((prev) => !prev)}
                                        >
                                            <ChevronDown className="mr-1 h-4 w-4" />
                                            选择模型
                                        </Button>
                                        {isModelDropdownOpen && (
                                            <div className="absolute left-0 top-full mt-1 z-20 w-full max-h-52 overflow-y-auto rounded-md border bg-white shadow-lg">
                                                {models.length === 0 ? (
                                                    <div className="px-4 py-3 text-sm text-muted-foreground">
                                                        暂无可用模型
                                                    </div>
                                                ) : (
                                                    models.map((model) => (
                                                        <button
                                                            key={model.id}
                                                            type="button"
                                                            className={[
                                                                "w-full text-left px-4 py-2 text-sm hover:bg-muted/30 transition-colors",
                                                                formState.selectedModel === model.name
                                                                    ? "bg-primary/10 text-primary font-medium"
                                                                    : "text-foreground",
                                                            ].join(" ")}
                                                            onClick={() => {
                                                                setFormState((prev) => ({
                                                                    ...prev,
                                                                    selectedModel: model.name,
                                                                }))
                                                                setIsModelDropdownOpen(false)
                                                            }}
                                                        >
                                                            {model.name}
                                                        </button>
                                                    ))
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* 训练方法 */}
                            <div className="mt-6 space-y-3 max-w-2xl">
                                <div className="flex items-center justify-between">
                                    <h3 className={[
                                        "text-sm font-medium",
                                        formState.selectedModel ? "text-foreground" : "text-muted-foreground",
                                    ].join(" ")}>训练方法</h3>
                                    <span className="text-[11px] text-muted-foreground">
                                        {formState.selectedModel
                                            ? "默认选择高效训练,可根据资源情况切换"
                                            : "请先选择模型"}
                                    </span>
                                </div>
                                <div className={[
                                    "flex flex-wrap gap-3",
                                    !formState.selectedModel ? "opacity-40 pointer-events-none" : "",
                                ].join(" ")}>
                                    {TRAINING_METHOD_OPTIONS.map((option) => {
                                        const isActive = formState.trainingMethod === option.key
                                        return (
                                            <button
                                                key={option.key}
                                                type="button"
                                                disabled={!formState.selectedModel}
                                                onClick={() => handleTrainingMethodChange(option.key)}
                                                className={[
                                                    "inline-flex min-w-[140px] items-center gap-2 rounded-full border px-4 py-2 text-sm transition",
                                                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                                                    isActive
                                                        ? "border-primary bg-primary/5 text-primary"
                                                        : "border-border text-muted-foreground hover:border-primary/70 hover:text-foreground",
                                                ].join(" ")}
                                            >
                                                <span
                                                    className={[
                                                        "inline-flex h-3 w-3 items-center justify-center rounded-full border",
                                                        isActive ? "border-primary bg-primary" : "border-muted-foreground/40",
                                                    ].join(" ")}
                                                    aria-hidden="true"
                                                />
                                                <span>{option.label}</span>
                                            </button>
                                        )
                                    })}
                                </div>
                                {formState.selectedModel && (
                                    formState.trainingMethod === "efficient" ? (
                                        <p className="text-xs text-muted-foreground">
                                            当前选择: 高效训练, 仅对部分参数进行更新, 资源占用更低, 适合多数场景。
                                        </p>
                                    ) : (
                                        <p className="text-xs text-muted-foreground">
                                            当前选择: 全参训练, 对基础模型全部参数进行更新, 需要更高算力资源。
                                        </p>
                                    )
                                )}
                            </div>

                            {/* 参数配置 */}
                            {formState.selectedModel && (
                                <div className="mt-6">
                                    <div className="flex items-center justify-between mb-3">
                                        <h3 className="text-sm font-medium text-foreground flex items-center gap-2">
                                            <SlidersHorizontal className="h-4 w-4" />
                                            参数配置
                                        </h3>
                                        <button
                                            type="button"
                                            onClick={handleResetParameters}
                                            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                                        >
                                            <RotateCw className="h-3 w-3" />
                                            恢复默认配置
                                        </button>
                                    </div>

                                    {isParamConfigExpanded && (
                                        <div className="rounded-lg border overflow-hidden">
                                            <table className="w-full text-sm">
                                                <thead>
                                                    <tr className="bg-muted/40 border-b">
                                                        <th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground w-[180px]">参数名称</th>
                                                        <th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground w-[260px]">配置</th>
                                                        <th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">说明</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y">
                                                    {PARAMETER_FIELD_CONFIGS
                                                        .filter(field =>
                                                            !field.onlyForEfficient || formState.trainingMethod === "efficient"
                                                        )
                                                        .map((field) => {
                                                        const value = formState.parameters[field.key]
                                                        return (
                                                            <tr key={field.key} className="hover:bg-muted/20">
                                                                <td className="px-4 py-3">
                                                                    <code className="text-xs font-mono text-foreground/80">{field.label}</code>
                                                                </td>
                                                                <td className="px-4 py-3">
                                                                    {!field.editable ? (
                                                                        <span className="text-sm text-foreground/70">{String(value)}</span>
                                                                    ) : field.inputType === "select" ? (
                                                                        <select
                                                                            value={String(value)}
                                                                            onChange={(e) => handleParameterChange(field.key, e.target.value)}
                                                                            className="h-8 rounded-md border border-input bg-background px-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                                                        >
                                                                            {field.selectOptions?.map((opt) => (
                                                                                <option key={opt} value={opt}>{opt}</option>
                                                                            ))}
                                                                        </select>
                                                                    ) : (
                                                                        <div className="flex items-center gap-2">
                                                                            <Input
                                                                                type={field.inputType === "number" ? "number" : "text"}
                                                                                className="h-8 w-24 text-sm"
                                                                                value={String(value)}
                                                                                min={field.min}
                                                                                max={field.max}
                                                                                step={field.step}
                                                                                onChange={(e) => {
                                                                                    const v = field.inputType === "number"
                                                                                        ? Number(e.target.value)
                                                                                        : e.target.value
                                                                                    handleParameterChange(field.key, v)
                                                                                }}
                                                                            />
                                                                            {field.range && (
                                                                                <span className="text-xs text-muted-foreground whitespace-nowrap">{field.range}</span>
                                                                            )}
                                                                        </div>
                                                                    )}
                                                                </td>
                                                                <td className="px-4 py-3">
                                                                    <span className="text-xs text-muted-foreground line-clamp-2">{field.description}</span>
                                                                </td>
                                                            </tr>
                                                        )
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => setIsParamConfigExpanded((prev) => !prev)}
                                        className="mt-2 flex items-center gap-1 text-xs text-primary hover:underline"
                                    >
                                        {isParamConfigExpanded
                                            ? <><ChevronUp className="h-3 w-3" />收起配置</>
                                            : <><ChevronDown className="h-3 w-3" />展开配置</>
                                        }
                                    </button>
                                </div>
                            )}
                        </section>
                    </CardContent>
                </Card>

                {/* 数据配置 */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">数据配置</CardTitle>
                        <CardDescription className="text-xs">
                            选择参与训练的数据集,并配置验证集的划分方式
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {/* 训练集 */}
                        <section aria-label="训练集">
                            <h2 className="mb-3 text-sm font-medium text-foreground">训练集</h2>
                            <div className="flex items-center gap-3">
                                <div className="w-150">
                                    <DatasetVersionSelector
                                        datasets={datasets}
                                        versions={versions}
                                        selected={trainingSelected}
                                        onSelectionChange={setTrainingSelected}
                                        placeholder="请选择训练集"
                                    />
                                </div>
                                <div className="flex items-center gap-3">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        className="h-9 w-9 rounded-full"
                                        onClick={() => { fetchDatasets(); fetchVersions() }}
                                    >
                                        <RotateCw className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="text-primary"
                                        onClick={() => router.push("/workbench/datamanagement/dataset/create-dataset")}
                                    >
                                        <Plus className="mr-1 h-4 w-4" />
                                        新增数据集
                                    </Button>
                                </div>
                            </div>
                        </section>

                        {/* 验证集 */}
                        <section aria-label="验证集">
                            <div className="mb-3 flex items-center gap-1">
                                <h2 className="text-sm font-medium text-foreground">验证集</h2>
                                <span className="text-destructive">*</span>
                            </div>
                            <div className="flex flex-wrap gap-3">
                                {[
                                    { key: "auto" as ValidationSetType, label: "自动切分" },
                                    { key: "manual" as ValidationSetType, label: "选择数据集" },
                                ].map((option) => {
                                    const isActive = formState.validationSetType === option.key
                                    return (
                                        <button
                                            key={option.key}
                                            type="button"
                                            aria-pressed={isActive}
                                            onClick={() => handleValidationTypeChange(option.key)}
                                            className={[
                                                "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition",
                                                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                                                isActive
                                                    ? "border-primary bg-primary/5 text-primary"
                                                    : "border-border text-muted-foreground hover:border-primary/70 hover:text-foreground",
                                            ].join(" ")}
                                        >
                                            <span
                                                className={[
                                                    "inline-flex h-3 w-3 items-center justify-center rounded-full border",
                                                    isActive ? "border-primary bg-primary" : "border-muted-foreground/40",
                                                ].join(" ")}
                                                aria-hidden="true"
                                            />
                                            <span>{option.label}</span>
                                        </button>
                                    )
                                })}
                            </div>

                            {formState.validationSetType === "auto" ? (
                                <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                                    <span>从当前训练集随机分割</span>
                                    <Input
                                        type="number"
                                        className="h-9 w-20"
                                        min={1}
                                        max={50}
                                        value={formState.validationSplitPercent}
                                        onChange={(event) =>
                                            handleValidationSplitPercentChange(event.target.value)
                                        }
                                    />
                                    <span>% 作为验证集</span>
                                </div>
                            ) : (
                                <div className="mt-4 w-150">
                                    <DatasetVersionSelector
                                        datasets={datasets}
                                        versions={versions}
                                        selected={validationSelected}
                                        onSelectionChange={setValidationSelected}
                                        placeholder="请选择验证集数据集"
                                    />
                                </div>
                            )}
                        </section>
                    </CardContent>
                </Card>

                {/* 训练产出 */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">训练产出</CardTitle>
                        <CardDescription className="text-xs">
                            配置导出模型的名称
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {/* 模型名称 */}
                        <section aria-label="模型名称">
                            <FieldGroup>
                                <Field className="w-150">
                                    <div className="flex items-center justify-between">
                                        <FieldLabel>模型名称</FieldLabel>
                                        <span className="text-xs text-muted-foreground">
                                            {formState.modelName.length} / {MODEL_NAME_MAX_LENGTH}
                                        </span>
                                    </div>
                                    <Input
                                        placeholder="请输入模型名称"
                                        value={formState.modelName}
                                        onChange={(event) => handleModelNameChange(event.target.value)}
                                    />
                                </Field>
                            </FieldGroup>
                        </section>
                    </CardContent>
                </Card>

                {/* 操作按钮 */}
                <div className="flex items-center justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={() => router.push("/workbench/customization/finetuning")}
                    >
                        取消
                    </Button>
                    <Button
                        className="bg-primary hover:bg-primary/90"
                        onClick={handleSubmit}
                    >
                        开始训练
                    </Button>
                </div>
            </div>
        </div>
    )
}

