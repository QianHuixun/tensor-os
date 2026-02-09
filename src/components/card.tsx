
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Cardn1 from './ui/card-01';

export default function OutlinedCard({
  modelName,
  createTime,
  onDelete,
  onClick,
}: {
  modelName: string;
  createTime: string;
  onDelete?: () => void;
  onClick?: () => void;
}) {
  return (
    <Box sx={{ minWidth: 275 }}>
      <Card>
        <Cardn1 modelName={modelName} createTime={createTime} onDelete={onDelete} onClick={onClick} />
      </Card>
    </Box>
  );
}
