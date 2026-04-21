import { Card, CardContent } from "@/src/components/ui/card"
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/src/components/ui/field"
import { Input } from "@/src/components/ui/input"
import { useCreateDatasetFormStore } from "@/src/lib/stores/dataset/create-dataset-form.store"

const maxDescriptionLength = 300

export function BasicInfoCard() {
  const datasetName = useCreateDatasetFormStore((s) => s.datasetName)
  const description = useCreateDatasetFormStore((s) => s.description)
  const setDatasetName = useCreateDatasetFormStore((s) => s.setDatasetName)
  const setDescription = useCreateDatasetFormStore((s) => s.setDescription)

  const handleDescriptionChange = (value: string) => {
    if (value.length <= maxDescriptionLength) {
      setDescription(value)
    }
  }

  return (
    <Card className="gap-0 py-0">
      <CardContent className="p-4">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="datasetName">
              数据集名称
              <span className="text-destructive ml-1">*</span>
            </FieldLabel>
            <Input
              id="datasetName"
              placeholder="请输入数据集名称"
              value={datasetName}
              onChange={(e) => setDatasetName(e.target.value)}
              required
            />
          </Field>

          <Field>
            <div className="flex items-center justify-between">
              <FieldLabel htmlFor="description">数据集描述</FieldLabel>
              <span className="text-sm text-muted-foreground">
                {description.length}/{maxDescriptionLength}
              </span>
            </div>
            <textarea
              id="description"
              placeholder="请输入描述,如数据集的用途、简介等"
              value={description}
              onChange={(e) => handleDescriptionChange(e.target.value)}
              className="min-h-[100px] w-full resize-y px-3 py-2 outline-none focus:border-[#155db8] focus:ring-3 focus:ring-[#155db8]/15"
              rows={4}
            />
          </Field>
        </FieldGroup>
      </CardContent>
    </Card>
  )
}
