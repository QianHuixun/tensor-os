import { Card, CardContent } from "@/src/components/ui/card"
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/src/components/ui/field"
import { Input } from "@/src/components/ui/input"

type BasicInfoCardProps = {
  datasetName: string
  description: string
  maxDescriptionLength: number
  onDatasetNameChange: (value: string) => void
  onDescriptionChange: (value: string) => void
}

export function BasicInfoCard({
  datasetName,
  description,
  maxDescriptionLength,
  onDatasetNameChange,
  onDescriptionChange,
}: BasicInfoCardProps) {
  return (
    <Card>
      <CardContent className="pt-6">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="datasetName">
              数据集名称
              <span className="text-red-500 ml-1">*</span>
            </FieldLabel>
            <Input
              id="datasetName"
              placeholder="请输入数据集名称"
              value={datasetName}
              onChange={(e) => onDatasetNameChange(e.target.value)}
              required
            />
          </Field>

          <Field>
            <div className="flex items-center justify-between">
              <FieldLabel htmlFor="description">数据集描述</FieldLabel>
              <span className="text-sm text-gray-500">
                {description.length}/{maxDescriptionLength}
              </span>
            </div>
            <textarea
              id="description"
              placeholder="请输入描述,如数据集的用途、简介等"
              value={description}
              onChange={(e) => onDescriptionChange(e.target.value)}
              className="w-full min-h-[100px] px-3 py-2 text-sm border rounded-md resize-y focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={4}
            />
          </Field>
        </FieldGroup>
      </CardContent>
    </Card>
  )
}
