"use client"

import Box from '@mui/material/Box';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';

export default function Cardn2({
  modelName,
  createTime,
}: {
  modelName: string;
  createTime: string;
}) {
  return (
    <Box>
      <CardContent>
        <Typography gutterBottom sx={{ color: 'text.secondary', fontSize: 14 }}>
          {createTime}
        </Typography>
        <Typography variant="h5" component="div">
          {modelName}
        </Typography>
        <Typography sx={{ color: 'text.secondary', mb: 1.5 }}>adjective</Typography>
        <Typography variant="body2">
          well meaning and kindly.
          <br />
          {'"a benevolent smile"'}
        </Typography>
      </CardContent>
    </Box>
  );
}
