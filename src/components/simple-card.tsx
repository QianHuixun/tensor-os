
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Cardn2 from './ui/card-02';

export default function OutlinedCard({
  modelName,
  createTime,
}: {
  modelName: string;
  createTime: string;
}) {
  return (
    <Box sx={{ minWidth: 275 }}>
      <Card>
        <Cardn2 modelName={modelName} createTime={createTime} />
      </Card>
    </Box>
  );
}
