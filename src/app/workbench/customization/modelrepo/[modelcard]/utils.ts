export const canPreview = (fileSize: number) => {
  const maxPreviewSize = 5 * 1024 * 1024
  return fileSize < maxPreviewSize
}

export const isImageFile = (fileName: string) => {
  const ext = fileName.split(".").pop()?.toLowerCase()
  return ["png", "jpg", "jpeg", "gif", "svg", "webp"].includes(ext || "")
}

export const isTextFile = (fileName: string) => {
  const name = fileName.toLowerCase()
  const ext = fileName.split(".").pop()?.toLowerCase()

  const textExtensions = [
    "txt",
    "md",
    "json",
    "yaml",
    "yml",
    "xml",
    "html",
    "css",
    "js",
    "ts",
    "jsx",
    "tsx",
    "py",
    "java",
    "cpp",
    "c",
    "h",
    "sh",
    "bash",
    "zsh",
    "fish",
    "ps1",
    "bat",
    "cmd",
    "ini",
    "conf",
    "config",
    "toml",
    "properties",
    "env",
    "gitignore",
    "gitattributes",
    "editorconfig",
    "dockerfile",
    "makefile",
    "cmake",
    "gradle",
    "maven",
    "pom",
    "lock",
    "log",
    "csv",
    "tsv",
    "diff",
    "patch",
  ]

  if (ext && textExtensions.includes(ext)) {
    return true
  }

  const textFileNames = [
    ".gitignore",
    ".gitattributes",
    ".editorconfig",
    "dockerfile",
    "makefile",
    "readme",
    "license",
    "changelog",
    "authors",
    "contributors",
  ]
  if (textFileNames.some((tf) => name === tf || name.endsWith(tf) || name.includes(`/${tf}`))) {
    return true
  }

  if (name.startsWith(".") && name.split(".").length === 2) {
    return true
  }

  return false
}

export const formatCommitTime = (timestamp: string) => {
  try {
    const date = new Date(timestamp)
    return date.toLocaleString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
  } catch {
    return timestamp
  }
}

export const truncateCommitMessage = (message: string, maxLength: number = 100) => {
  if (message.length <= maxLength) return message
  return message.substring(0, maxLength) + "..."
}
