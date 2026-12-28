/*
 * Cade's answers as formatted text: lists, bold, tables, in this app's colors.
 */
import { PLACEHOLDER_RE } from "@openreturn/engine";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { linkedDocumentId } from "../viewModels/documentLink";

const SUBTLE = { background: "var(--bg-subtle)" };

interface TreeNode {
  type: string;
  value?: string;
  children?: TreeNode[];
}

/*
 * Markdown takes "[ORG-1]: $10" for a link definition. Escape the opening
 * bracket before parsing. Only literal text such as code keeps the escape.
 */
const escapedToken = new RegExp(String.raw`\\(?=${PLACEHOLDER_RE.source})`, "g");

/* On the text that is read from the Markdown: a value makes no Markdown, and gets into no link's address. */
const shownWith = (show: (text: string) => string) => () =>
  function visit(node: TreeNode): void {
    if (node.type === "text" && node.value) node.value = show(node.value.replace(escapedToken, ""));
    node.children?.forEach(visit);
  };

export function Markdown(props: {
  children: string;
  /** Puts what the person is to see in place of a token such as [NAME-1] (core/readHere.ts). */
  show?: (text: string) => string;
  /** Opens a stored document that the text links to ("/documents/<id>"). */
  onOpenDocument?: (documentId: string) => void;
}) {
  const { onOpenDocument } = props;
  return (
    <div className="text-[15px] leading-[1.68]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[shownWith(props.show ?? ((text) => text))]}
        components={{
          p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
          ul: ({ children }) => (
            <ul className="mb-3 list-disc space-y-1 pl-5 last:mb-0">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-3 list-decimal space-y-1 pl-5 last:mb-0">{children}</ol>
          ),
          h1: ({ children }) => (
            <h1 className="mt-4 mb-2 text-[19px] font-semibold first:mt-0">{children}</h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-4 mb-2 text-[17px] font-semibold first:mt-0">{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-3 mb-1.5 text-[15px] font-semibold first:mt-0">{children}</h3>
          ),
          strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
          a: ({ href, children }) => {
            const documentId = linkedDocumentId(href);
            return documentId !== null && onOpenDocument ? (
              <button
                onClick={() => onOpenDocument(documentId)}
                className="underline"
                style={{ color: "var(--accent-fg)" }}
              >
                {children}
              </button>
            ) : (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
                style={{ color: "var(--accent-fg)" }}
              >
                {children}
              </a>
            );
          },
          code: ({ children, className }) =>
            className?.startsWith("language-") ? (
              <code className={className}>{children}</code>
            ) : (
              <code className="rounded px-1.5 py-0.5 font-mono text-[0.9em]" style={SUBTLE}>
                {children}
              </code>
            ),
          pre: ({ children }) => (
            <pre
              className="my-3 overflow-x-auto rounded-lg p-3 font-mono text-[13px]"
              style={SUBTLE}
            >
              {children}
            </pre>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-3 border-l-2 pl-4" style={{ color: "var(--text-secondary)" }}>
              {children}
            </blockquote>
          ),
          hr: () => <hr className="my-4" />,
          table: ({ children }) => (
            <div className="my-3 overflow-x-auto rounded-lg border">
              <table className="w-full border-collapse text-[13.5px]">{children}</table>
            </div>
          ),
          thead: ({ children }) => <thead style={SUBTLE}>{children}</thead>,
          tr: ({ children }) => <tr className="border-b last:border-b-0">{children}</tr>,
          th: ({ children, style }) => (
            <th className="px-3 py-2 text-left font-semibold" style={style}>
              {children}
            </th>
          ),
          td: ({ children, style }) => (
            <td className="px-3 py-2 align-top tabular-nums" style={style}>
              {children}
            </td>
          ),
        }}
      >
        {props.children.replace(PLACEHOLDER_RE, "\\$&")}
      </ReactMarkdown>
    </div>
  );
}
