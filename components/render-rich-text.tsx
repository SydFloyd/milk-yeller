import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { richTextToMarkdown } from "@/lib/rich-text";

export function RenderRichText({ data }: { data: unknown }) {
  return (
    <div>
      <Markdown remarkPlugins={[remarkGfm]} skipHtml>
        {richTextToMarkdown(data)}
      </Markdown>
    </div>
  );
}
