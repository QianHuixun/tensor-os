"use client"

import * as React from 'react';
import Box from '@mui/material/Box';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { useState } from 'react';

export default function Cardn1({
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
  const [hover, setHover] = useState(false);

  const handleMouseEnter = () => {
    setHover(true);
  };
  const handleMouseLeave = () => {
    setHover(false);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation(); // 阻止事件冒泡，避免触发卡片的 onClick
    if (onDelete) {
      // 确认删除
      if (window.confirm(`确定要删除模型 "${modelName}" 吗？`)) {
        onDelete();
      }
    }
  };

  const handleClick = () => {
    if (onClick) {
      onClick();
    }
  };

  return (
    <Box
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      sx={{
        backgroundColor: hover ? 'rgba(0, 0, 0, 0.05)' : 'transparent',
        transition: 'background-color 0.3s ease',
        cursor: onClick ? 'pointer' : 'default',
      }}
    >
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
      <CardActions>
        <Button
          size="small"
          onClick={handleDelete}
          color="error"
          sx={{
            color: 'error.main',
            '&:hover': {
              backgroundColor: 'error.light',
              color: 'error.contrastText',
            },
          }}
        >
          删除
        </Button>
      </CardActions>
    </Box>
  );
}
