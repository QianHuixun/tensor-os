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
    <Card className="min-w-[275px] gap-0 py-0">
      <Cardn2 modelName={modelName} createTime={createTime} />
    </Card>
  )
}
