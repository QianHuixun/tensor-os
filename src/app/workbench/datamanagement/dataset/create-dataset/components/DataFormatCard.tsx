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
    <Card className="gap-0 py-0">
      <CardContent className="p-4">
        <FieldGroup>
          <Field>
            <FieldLabel>数据用途</FieldLabel>
            <div className="flex gap-3">
              <Button
                type="button"
                variant={dataUsage === "fineTuning" ? "default" : "outline"}
                onClick={() => setDataUsage("fineTuning")}
                className="h-8 px-3"
              >
                模型精调
              </Button>
            </div>
          </Field>

          <Field>
            <FieldLabel>数据格式</FieldLabel>
            <div className="flex gap-2 border-b border-[#e6eaf0]">
              <button
                type="button"
                onClick={() => handleDataFormatChange("textGeneration")}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                  dataFormat === "textGeneration"
                    ? "border-[#155db8] text-[#155db8]"
                    : "border-transparent text-[#697386] hover:text-[#171c26]"
                }`}
              >
                文本生成
              </button>
              <button
                type="button"
                onClick={() => handleDataFormatChange("visualUnderstanding")}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors relative ${
                  dataFormat === "visualUnderstanding"
                    ? "border-[#155db8] text-[#155db8]"
                    : "border-transparent text-[#697386] hover:text-[#171c26]"
                }`}
              >
                视觉理解
                <span className="ml-2 rounded-[4px] bg-[#f2fbef] px-1.5 py-0.5 text-xs text-[#347a31]">Beta</span>
              </button>
              <button
                type="button"
                onClick={() => handleDataFormatChange("vectorization")}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                  dataFormat === "vectorization"
                    ? "border-[#155db8] text-[#155db8]"
                    : "border-transparent text-[#697386] hover:text-[#171c26]"
                }`}
              >
                向量化
              </button>
            </div>

            {dataFormat === "textGeneration" && (
              <div className="mt-4 space-y-4">
                <label className="console-choice flex cursor-pointer items-start gap-3 p-4 hover:bg-[#f8fbff]">
                  <input
                    type="radio"
                    name="textGenerationType"
                    value="sft"
                    checked={textGenerationType === "sft"}
                    onChange={(e) => setTextGenerationType(e.target.value as TextGenerationType)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="text-[13px] font-medium text-[#171c26]">SFT 精调</div>
                    <div className="mt-1 text-[13px] text-[#697386]">
                      对话角色和文本组成的单轮或多轮的对话数据
                    </div>
                  </div>
                </label>

                <label className="console-choice flex cursor-pointer items-start gap-3 p-4 hover:bg-[#f8fbff]">
                  <input
                    type="radio"
                    name="textGenerationType"
                    value="dpo"
                    checked={textGenerationType === "dpo"}
                    onChange={(e) => setTextGenerationType(e.target.value as TextGenerationType)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="text-[13px] font-medium text-[#171c26]">直接偏好学习</div>
                    <div className="mt-1 text-[13px] text-[#697386]">
                      单轮或多轮的对话文本及对应的偏好回答数据
                    </div>
                  </div>
                </label>

                <label className="console-choice flex cursor-pointer items-start gap-3 p-4 hover:bg-[#f8fbff]">
                  <input
                    type="radio"
                    name="textGenerationType"
                    value="pretrain"
                    checked={textGenerationType === "pretrain"}
                    onChange={(e) => setTextGenerationType(e.target.value as TextGenerationType)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="text-[13px] font-medium text-[#171c26]">继续预训练</div>
                    <div className="mt-1 text-[13px] text-[#697386]">
                      无标注文本数据
                    </div>
                  </div>
                </label>
              </div>
            )}

            {dataFormat === "visualUnderstanding" && (
              <div className="mt-4 space-y-4">
                <label className="console-choice flex cursor-pointer items-start gap-3 p-4 hover:bg-[#f8fbff]">
                  <input
                    type="radio"
                    name="visualUnderstandingType"
                    value="sft"
                    checked={visualUnderstandingType === "sft"}
                    onChange={(e) => setVisualUnderstandingType(e.target.value as VisualUnderstandingType)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="text-[13px] font-medium text-[#171c26]">SFT 精调</div>
                    <div className="mt-1 text-[13px] text-[#697386]">
                      对话角色和图文组成的单轮或多轮的对话数据
                    </div>
                  </div>
                </label>

                <label className="console-choice flex cursor-pointer items-start gap-3 p-4 hover:bg-[#f8fbff]">
                  <input
                    type="radio"
                    name="visualUnderstandingType"
                    value="dpo"
                    checked={visualUnderstandingType === "dpo"}
                    onChange={(e) => setVisualUnderstandingType(e.target.value as VisualUnderstandingType)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="text-[13px] font-medium text-[#171c26]">视觉理解-DPO</div>
                    <div className="mt-1 text-[13px] text-[#697386]">视觉理解-DPO</div>
                  </div>
                </label>
              </div>
            )}

            {dataFormat === "vectorization" && (
              <div className="mt-4 space-y-4">
                <label className="console-choice flex cursor-pointer items-start gap-3 p-4 hover:bg-[#f8fbff]">
                  <input
                    type="radio"
                    name="vectorizationType"
                    value="sft"
                    checked={vectorizationType === "sft"}
                    onChange={(e) => setVectorizationType(e.target.value as VectorizationType)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="text-[13px] font-medium text-[#171c26]">SFT 精调</div>
                    <div className="mt-1 text-[13px] text-[#697386]">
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
