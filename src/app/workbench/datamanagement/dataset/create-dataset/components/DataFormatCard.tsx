import { Button } from "@/src/components/ui/button"
import { Card, CardContent } from "@/src/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/src/components/ui/field"
import type {
  DataFormat,
  DataUsage,
  TextGenerationType,
  VectorizationType,
  VisualUnderstandingType,
} from "@/src/app/workbench/datamanagement/dataset/create-dataset/utils"

type DataFormatCardProps = {
  dataUsage: DataUsage
  dataFormat: DataFormat
  textGenerationType: TextGenerationType
  visualUnderstandingType: VisualUnderstandingType
  vectorizationType: VectorizationType
  onDataUsageChange: (value: DataUsage) => void
  onDataFormatChange: (value: DataFormat) => void
  onTextGenerationTypeChange: (value: TextGenerationType) => void
  onVisualUnderstandingTypeChange: (value: VisualUnderstandingType) => void
  onVectorizationTypeChange: (value: VectorizationType) => void
}

export function DataFormatCard({
  dataUsage,
  dataFormat,
  textGenerationType,
  visualUnderstandingType,
  vectorizationType,
  onDataUsageChange,
  onDataFormatChange,
  onTextGenerationTypeChange,
  onVisualUnderstandingTypeChange,
  onVectorizationTypeChange,
}: DataFormatCardProps) {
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
                onClick={() => onDataUsageChange("fineTuning")}
                className={dataUsage === "fineTuning" ? "bg-blue-600 hover:bg-blue-700" : ""}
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
                onClick={() => onDataFormatChange("textGeneration")}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                  dataFormat === "textGeneration"
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-gray-600 hover:text-gray-900"
                }`}
              >
                文本生成
              </button>
              <button
                type="button"
                onClick={() => onDataFormatChange("visualUnderstanding")}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors relative ${
                  dataFormat === "visualUnderstanding"
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-gray-600 hover:text-gray-900"
                }`}
              >
                视觉理解
                <span className="ml-2 text-xs bg-green-100 text-green-600 px-1.5 py-0.5 rounded">Beta</span>
              </button>
              <button
                type="button"
                onClick={() => onDataFormatChange("vectorization")}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                  dataFormat === "vectorization"
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-gray-600 hover:text-gray-900"
                }`}
              >
                向量化
              </button>
            </div>

            {dataFormat === "textGeneration" && (
              <div className="mt-4 space-y-4">
                <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="textGenerationType"
                    value="sft"
                    checked={textGenerationType === "sft"}
                    onChange={(e) => onTextGenerationTypeChange(e.target.value as TextGenerationType)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="font-medium">SFT 精调</div>
                    <div className="text-sm text-gray-500 mt-1">
                      对话角色和文本组成的单轮或多轮的对话数据
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="textGenerationType"
                    value="dpo"
                    checked={textGenerationType === "dpo"}
                    onChange={(e) => onTextGenerationTypeChange(e.target.value as TextGenerationType)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="font-medium">直接偏好学习</div>
                    <div className="text-sm text-gray-500 mt-1">
                      单轮或多轮的对话文本及对应的偏好回答数据
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="textGenerationType"
                    value="pretrain"
                    checked={textGenerationType === "pretrain"}
                    onChange={(e) => onTextGenerationTypeChange(e.target.value as TextGenerationType)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="font-medium">继续预训练</div>
                    <div className="text-sm text-gray-500 mt-1">
                      无标注文本数据
                    </div>
                  </div>
                </label>
              </div>
            )}

            {dataFormat === "visualUnderstanding" && (
              <div className="mt-4 space-y-4">
                <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="visualUnderstandingType"
                    value="sft"
                    checked={visualUnderstandingType === "sft"}
                    onChange={(e) => onVisualUnderstandingTypeChange(e.target.value as VisualUnderstandingType)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="font-medium">SFT 精调</div>
                    <div className="text-sm text-gray-500 mt-1">
                      对话角色和图文组成的单轮或多轮的对话数据
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="visualUnderstandingType"
                    value="dpo"
                    checked={visualUnderstandingType === "dpo"}
                    onChange={(e) => onVisualUnderstandingTypeChange(e.target.value as VisualUnderstandingType)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="font-medium">视觉理解-DPO</div>
                    <div className="text-sm text-gray-500 mt-1">视觉理解-DPO</div>
                  </div>
                </label>
              </div>
            )}

            {dataFormat === "vectorization" && (
              <div className="mt-4 space-y-4">
                <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="vectorizationType"
                    value="sft"
                    checked={vectorizationType === "sft"}
                    onChange={(e) => onVectorizationTypeChange(e.target.value as VectorizationType)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="font-medium">SFT 精调</div>
                    <div className="text-sm text-gray-500 mt-1">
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
