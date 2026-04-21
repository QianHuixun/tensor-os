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
    <Card className="min-w-[275px] gap-0 rounded-[6px] border-[#e6eaf0] bg-white py-0 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-shadow hover:shadow-[0_8px_20px_rgba(15,23,42,0.08)]">
      <Cardn1
        modelName={modelName}
        createTime={createTime}
        onDelete={onDelete}
        onClick={onClick}
      />
    </Card>
  )
}
