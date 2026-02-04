  import { useState, useRef, useCallback } from "react"
 
 export const useDrag = () => {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [selectedFiles, setSelectedFiles] = useState<File[]>([])
    const [isDragging, setIsDragging] = useState(false)

      // 处理文件选择
    const handleFileSelect = useCallback((selectedFiles: FileList | null) => {
      if (!selectedFiles || selectedFiles.length === 0) return
      
      const newFiles = Array.from(selectedFiles)
      setSelectedFiles((prev) => [...prev, ...newFiles])
    }, [])
    // 处理文件夹输入变化（支持文件夹上传）
    const handleFolderInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      handleFileSelect(e.target.files)
      // 重置input，允许重复选择
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    }

    // 点击上传区域
    const handleClick = () => {
        fileInputRef.current?.click()
    }

    // 拖拽进入
    const handleDragEnter = (e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(true)
    }

    // 拖拽离开
    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(false)
    }

    // 拖拽悬停
    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
    }

    // 拖拽放下
    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(false)
        
        const droppedFiles = e.dataTransfer.files
        handleFileSelect(droppedFiles)
    }

   
    
    return {
        isDragging,
        setIsDragging,
        fileInputRef,
        selectedFiles,
        setSelectedFiles,
        handleDragEnter,
        handleDragLeave,
        handleDragOver,
        handleDrop,
        handleFileSelect,
        handleClick,
        handleFolderInputChange,
    }
}