import type { FC } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkBreaks from "remark-breaks";
import { cn } from "~/lib/utils";

const components: Components = {
  h1: ({ children }) => <h3 className="text-[1.25em] font-bold">{children}</h3>,
  h2: ({ children }) => <h4 className="text-[1.125em] font-bold">{children}</h4>,
  h3: ({ children }) => <h5 className="font-bold">{children}</h5>,
  h4: ({ children }) => <h5 className="font-bold">{children}</h5>,
  h5: ({ children }) => <h5 className="font-bold">{children}</h5>,
  h6: ({ children }) => <h5 className="font-bold">{children}</h5>,
  ul: ({ children }) => <ul className="flex list-disc flex-col gap-1 pl-5">{children}</ul>,
  ol: ({ children, start }) => (
    <ol start={start} className="flex list-decimal flex-col gap-1 pl-5">
      {children}
    </ol>
  ),
  blockquote: ({ children }) => (
    <blockquote className="flex flex-col gap-2 border-l-2 border-border pl-3 text-muted-foreground">
      {children}
    </blockquote>
  ),
  pre: ({ children }) => (
    <pre className="max-w-full overflow-x-auto rounded-lg bg-muted px-2 py-2 whitespace-pre">
      {children}
    </pre>
  ),
  code: ({ children }) => (
    <code className="rounded-[4px] bg-muted px-1 font-mono text-[0.875em]">{children}</code>
  ),
  a: ({ children, href }) =>
    href ? (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-bold text-brand-ink underline underline-offset-4"
      >
        {children}
      </a>
    ) : (
      children
    ),
};

const keepWebLinks = (url: string) => (/^https?:\/\//i.test(url) ? url : "");

export const UserText: FC<{ text: string; markdown: boolean; className?: string }> = ({
  text,
  markdown,
  className,
}) =>
  markdown ? (
    <Markdown source={text} className={className} />
  ) : (
    <p className={cn("wrap-break-word whitespace-pre-wrap", className)}>{text}</p>
  );

export const MarkdownPreview: FC<{ source: string }> = ({ source }) => (
  <section
    aria-label="Preview"
    className="min-w-0 rounded-xl border border-dashed border-border px-3 py-2 text-sm leading-relaxed"
  >
    <p className="mb-1 text-xs font-bold text-muted-foreground">Preview</p>
    <Markdown source={source} />
  </section>
);

export const Markdown: FC<{ source: string; className?: string | undefined }> = ({
  source,
  className,
}) => (
  <div className={cn("flex max-w-full min-w-0 flex-col gap-2 wrap-break-word", className)}>
    <ReactMarkdown
      remarkPlugins={[remarkBreaks]}
      components={components}
      disallowedElements={["img"]}
      urlTransform={keepWebLinks}
    >
      {source}
    </ReactMarkdown>
  </div>
);
