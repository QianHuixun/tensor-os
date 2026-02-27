import { Card } from "@/src/components/ui/card"
import Cardn1 from "@/src/components/ui/card-01"

export default function OutlinedCard({
  modelName,
  createTime,
  onDelete,
  onClick,
}: {
  modelName: string
  createTime: string
  onDelete?: () => void
  onClick?: () => void
}) {
  return (
    <Card className="min-w-[275px] gap-0 py-0">
      <Cardn1
        modelName={modelName}
        createTime={createTime}
        onDelete={onDelete}
        onClick={onClick}
      />
    </Card>
  )
}
