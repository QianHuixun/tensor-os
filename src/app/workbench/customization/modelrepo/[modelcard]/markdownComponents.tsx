import type { Components } from "react-markdown"

export const markdownComponents: Components = {
  code: ({ className, children, ...props }) => {
    const match = /language-(\w+)/.exec(className || "")
    const isInline = !match
    return !isInline && match ? (
      <pre className="bg-foreground text-background p-4 rounded-lg overflow-x-auto my-4">
        <code className={["bg-transparent", className].filter(Boolean).join(" ")} {...props}>
          {children}
        </code>
      </pre>
    ) : (
      <code className="bg-muted text-foreground px-1.5 py-0.5 rounded text-sm font-mono" {...props}>
        {children}
      </code>
    )
  },
  h1: ({ children }) => <h1 className="text-2xl font-bold mt-6 mb-4 text-foreground">{children}</h1>,
  h2: ({ children }) => <h2 className="text-xl font-bold mt-5 mb-3 text-foreground">{children}</h2>,
  h3: ({ children }) => <h3 className="text-lg font-bold mt-4 mb-2 text-foreground">{children}</h3>,
  p: ({ children }) => <p className="mb-4 text-foreground/80 leading-relaxed">{children}</p>,
  ul: ({ children }) => <ul className="list-disc list-inside mb-4 space-y-1 text-foreground/80">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal list-inside mb-4 space-y-1 text-foreground/80">{children}</ol>,
  a: ({ href, children, ...props }) => (
    <a href={href} className="text-primary hover:underline" target="_blank" rel="noopener noreferrer" {...props}>
      {children}
    </a>
  ),
  img: ({ src, alt, ...props }) => (
    <img src={src} alt={alt || ""} className="max-w-full h-auto rounded" {...props} />
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-l-4 border-border pl-4 italic text-muted-foreground my-4">{children}</blockquote>
  ),
}
