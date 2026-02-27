import { Button } from "@/src/components/ui/button"
import { Card, CardContent } from "@/src/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/src/components/ui/field"
import { useCreateDatasetFormStore } from "@/src/lib/stores/dataset/create-dataset-form.store"
import type {
  TextGenerationType,
  VectorizationType,
  VisualUnderstandingType,
} from "@/src/lib/types/dataset"

export function DataFormatCard() {
  const dataUsage = useCreateDatasetFormStore((s) => s.dataUsage)
  const dataFormat = useCreateDatasetFormStore((s) => s.dataFormat)
  const textGenerationType = useCreateDatasetFormStore((s) => s.textGenerationType)
  const visualUnderstandingType = useCreateDatasetFormStore((s) => s.visualUnderstandingType)
  const vectorizationType = useCreateDatasetFormStore((s) => s.vectorizationType)
  const setDataUsage = useCreateDatasetFormStore((s) => s.setDataUsage)
  const handleDataFormatChange = useCreateDatasetFormStore((s) => s.handleDataFormatChange)
  const setTextGenerationType = useCreateDatasetFormStore((s) => s.setTextGenerationType)
  const setVisualUnderstandingType = useCreateDatasetFormStore((s) => s.setVisualUnderstandingType)
  const setVectorizationType = useCreateDatasetFormStore((s) => s.setVectorizationType)

  return (
    <Card>
      <CardContent className="pt-6">
        <FieldGroup>
          <Field>
            <FieldLabel>数据用途</FieldLabel>
            <div className="flex gap-4">
              <Button
                type="button"
                variant={dataUsage === "fineTuning" ? "default" : "outline"}
                onClick={() => setDataUsage("fineTuning")}
                className={dataUsage === "fineTuning" ? "bg-primary hover:bg-primary/90" : ""}
              >
                模型精调
              </Button>
            </div>
          </Field>

          <Field>
            <FieldLabel>数据格式</FieldLabel>
            <div className="flex gap-2 border-b">
              <button
                type="button"
                onClick={() => handleDataFormatChange("textGeneration")}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                  dataFormat === "textGeneration"
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                文本生成
              </button>
              <button
                type="button"
                onClick={() => handleDataFormatChange("visualUnderstanding")}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors relative ${
                  dataFormat === "visualUnderstanding"
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                视觉理解
                <span className="ml-2 text-xs bg-chart-2/10 text-chart-2 px-1.5 py-0.5 rounded">Beta</span>
              </button>
              <button
                type="button"
                onClick={() => handleDataFormatChange("vectorization")}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                  dataFormat === "vectorization"
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                向量化
              </button>
            </div>

            {dataFormat === "textGeneration" && (
              <div className="mt-4 space-y-4">
                <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-muted/30">
                  <input
                    type="radio"
                    name="textGenerationType"
                    value="sft"
                    checked={textGenerationType === "sft"}
                    onChange={(e) => setTextGenerationType(e.target.value as TextGenerationType)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="font-medium">SFT 精调</div>
                    <div className="text-sm text-muted-foreground mt-1">
                      对话角色和文本组成的单轮或多轮的对话数据
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-muted/30">
                  <input
                    type="radio"
                    name="textGenerationType"
                    value="dpo"
                    checked={textGenerationType === "dpo"}
                    onChange={(e) => setTextGenerationType(e.target.value as TextGenerationType)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="font-medium">直接偏好学习</div>
                    <div className="text-sm text-muted-foreground mt-1">
                      单轮或多轮的对话文本及对应的偏好回答数据
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-muted/30">
                  <input
                    type="radio"
                    name="textGenerationType"
                    value="pretrain"
                    checked={textGenerationType === "pretrain"}
                    onChange={(e) => setTextGenerationType(e.target.value as TextGenerationType)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="font-medium">继续预训练</div>
                    <div className="text-sm text-muted-foreground mt-1">
                      无标注文本数据
                    </div>
                  </div>
                </label>
              </div>
            )}

            {dataFormat === "visualUnderstanding" && (
              <div className="mt-4 space-y-4">
                <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-muted/30">
                  <input
                    type="radio"
                    name="visualUnderstandingType"
                    value="sft"
                    checked={visualUnderstandingType === "sft"}
                    onChange={(e) => setVisualUnderstandingType(e.target.value as VisualUnderstandingType)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="font-medium">SFT 精调</div>
                    <div className="text-sm text-muted-foreground mt-1">
                      对话角色和图文组成的单轮或多轮的对话数据
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-muted/30">
                  <input
                    type="radio"
                    name="visualUnderstandingType"
                    value="dpo"
                    checked={visualUnderstandingType === "dpo"}
                    onChange={(e) => setVisualUnderstandingType(e.target.value as VisualUnderstandingType)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="font-medium">视觉理解-DPO</div>
                    <div className="text-sm text-muted-foreground mt-1">视觉理解-DPO</div>
                  </div>
                </label>
              </div>
            )}

            {dataFormat === "vectorization" && (
              <div className="mt-4 space-y-4">
                <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-muted/30">
                  <input
                    type="radio"
                    name="vectorizationType"
                    value="sft"
                    checked={vectorizationType === "sft"}
                    onChange={(e) => setVectorizationType(e.target.value as VectorizationType)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="font-medium">SFT 精调</div>
                    <div className="text-sm text-muted-foreground mt-1">
                      用户问题和正负例文本数据
                    </div>
                  </div>
                </label>
              </div>
            )}
          </Field>
        </FieldGroup>
      </CardContent>
    </Card>
  )
}
