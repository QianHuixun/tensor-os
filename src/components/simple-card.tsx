import { Card } from "@/src/components/ui/card"
import Cardn2 from "@/src/components/ui/card-02"

export default function OutlinedCard({
  modelName,
  createTime,
}: {
  modelName: string
  createTime: string
}) {
  return (
    <Card className="min-w-[275px] gap-0 rounded-[6px] border-[#e6eaf0] bg-white py-0 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <Cardn2 modelName={modelName} createTime={createTime} />
    </Card>
  )
}
