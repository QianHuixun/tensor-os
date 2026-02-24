import { Archive, Code, File, FileText, Image as ImageIcon } from "lucide-react"

export const getFileIcon = (fileName: string) => {
  const ext = fileName.split(".").pop()?.toLowerCase()
  switch (ext) {
    case "json":
    case "yaml":
    case "yml":
    case "toml":
    case "py":
    case "js":
    case "ts":
    case "jsx":
    case "tsx":
    case "html":
    case "css":
    case "xml":
    case "jinja":
      return <Code className="h-5 w-5 text-primary" />
    case "png":
    case "jpg":
    case "jpeg":
    case "gif":
    case "svg":
    case "webp":
      return <ImageIcon className="h-5 w-5 text-chart-2" />
    case "zip":
    case "tar":
    case "gz":
    case "rar":
    case "7z":
      return <Archive className="h-5 w-5 text-chart-3" />
    case "md":
    case "txt":
    case "readme":
      return <FileText className="h-5 w-5 text-chart-5" />
    case "safetensors":
    case "bin":
    case "pt":
    case "pth":
      return <File className="h-5 w-5 text-chart-3" />
    default:
      return <File className="h-5 w-5 text-muted-foreground/80" />
  }
}
