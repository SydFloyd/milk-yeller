import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";

export function markdownToRichText(markdown: string) {
  return { format: "markdown" as const, markdown: markdown.trim() };
}

type LexicalNode = {
  type?: string;
  text?: string;
  format?: number;
  children?: LexicalNode[];
  tag?: string;
  url?: string;
  fields?: { url?: string };
  listType?: string;
  start?: number;
  checked?: boolean;
};
export type RichText =
  string | ReturnType<typeof markdownToRichText> | { root: LexicalNode };

function textNode(text: string, format = 0) {
  const code = format & 16;
  let value = text.replace(/([\\`*_~[\]<>])/g, "\\$1");
  if (code) {
    const fence = "`".repeat(
      Math.max(0, ...Array.from(text.matchAll(/`+/g), (m) => m[0].length)) + 1,
    );
    const space = /^`|`$/.test(text) ? " " : "";
    value = fence + space + text + space + fence;
  }
  const mark =
    (format & 4 ? "~~" : "") + (format & 1 ? "**" : "") + (format & 2 ? "*" : "");
  if (!mark) return value;
  return value.replace(/^(\s*)([\s\S]*?)(\s*)$/, (_, before, inner, after) =>
    inner ? before + mark + inner + [...mark].reverse().join("") + after : value,
  );
}

function lexical(node: LexicalNode, plain = false): string {
  if (typeof node?.text === "string")
    return plain ? node.text : textNode(node.text, node.format);
  const children = Array.isArray(node?.children) ? node.children : [];
  const inline = () => children.map((child) => lexical(child, plain)).join("");
  switch (node?.type) {
    case "linebreak":
      return plain ? "\n" : "  \n";
    case "horizontalrule":
    case "horizontal-rule":
      return plain ? "" : "---";
    case "heading": {
      const level = /^h[1-6]$/.test(node.tag ?? "") ? Number(node.tag![1]) : 2;
      return (plain ? "" : "#".repeat(level) + " ") + inline();
    }
    case "paragraph":
      return plain
        ? inline()
        : inline().replace(/^(#{1,6}|[-+] |\d+[.)] |---+$)/gm, (match) =>
            match.replace(/[^0-9]/, "\\$&"),
          );
    case "link":
    case "autolink": {
      const url = node.fields?.url ?? node.url;
      if (plain || !url) return inline();
      return (
        "[" +
        inline() +
        "](" +
        url.replace(
          /[\s()<>\\]/g,
          (ch) => "%" + ch.charCodeAt(0).toString(16).padStart(2, "0"),
        ) +
        ")"
      );
    }
    case "quote":
    case "blockquote":
      return plain ? inline() : inline().replace(/^/gm, "> ");
    case "list": {
      let number = node.start ?? 1;
      return children
        .map((item) => {
          const ordered = node.listType === "number" || node.tag === "ol";
          const nested = item.children?.[0]?.type === "list";
          const marker =
            plain || nested
              ? ""
              : ordered
                ? number++ + ". "
                : node.listType === "check"
                  ? item.checked
                    ? "- [x] "
                    : "- [ ] "
                  : "- ";
          const indent = " ".repeat(marker.length || 2);
          return (
            (nested && !plain ? indent : marker) +
            lexical(item, plain)
              .trim()
              .replace(/\n/g, "\n" + indent)
          );
        })
        .join("\n");
    }
    case "listitem":
      return children
        .map((child) => (child.type === "list" ? "\n" : "") + lexical(child, plain))
        .join("");
    case "root":
      return children
        .map((child) => lexical(child, plain))
        .filter(Boolean)
        .join("\n\n");
    default:
      return inline();
  }
}

function lexicalRoot(data: unknown) {
  if (data && typeof data === "object" && "root" in data && data.root) {
    return { ...(data.root as LexicalNode), type: "root" };
  }
}

export function richTextToMarkdown(data: unknown): string {
  if (typeof data === "string") return data;
  if (
    data &&
    typeof data === "object" &&
    "format" in data &&
    data.format === "markdown" &&
    "markdown" in data &&
    typeof data.markdown === "string"
  )
    return data.markdown;
  const root = lexicalRoot(data);
  return root ? lexical(root).trim() : "";
}

const markdownParser = unified().use(remarkParse).use(remarkGfm);

type MarkdownNode = {
  type: string;
  children?: MarkdownNode[];
  value?: string;
  alt?: string | null;
};
function plainMarkdown(node: MarkdownNode): string {
  if (node.type === "html") return "";
  if (node.type === "break") return "\n";
  if (!node.children) return node.value ?? node.alt ?? "";
  const separator =
    node.type === "root"
      ? "\n\n"
      : ["list", "listItem", "blockquote", "table", "tableRow"].includes(node.type)
        ? "\n"
        : "";
  return node.children.map(plainMarkdown).join(separator);
}

export function richTextToPlaintext(data: unknown): string {
  const root = lexicalRoot(data);
  if (root) return lexical(root, true).trim();
  const source = richTextToMarkdown(data);
  return source ? plainMarkdown(markdownParser.parse(source)).trim() : "";
}
