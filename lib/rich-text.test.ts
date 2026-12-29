import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RenderRichText } from "@/components/render-rich-text";
import { markdownToRichText, richTextToMarkdown, richTextToPlaintext } from "./rich-text";

const text = (text: string, format = 0) => ({ type: "text", text, format });
const block = (type: string, ...children: unknown[]) => ({ type, children });
const document = {
  root: block(
    "root",
    { ...block("heading", text("A quiet place")), tag: "h2" },
    block(
      "paragraph",
      text("Morning", 1),
      text(" light ", 2),
      text("by the "),
      { ...block("link", text("river")), fields: { url: "https://example.org/river" } },
      text("."),
    ),
    block("quote", text("One"), block("linebreak"), text("Two")),
    block(
      "list",
      block("listitem", text("Map", 16)),
      block("listitem", text("Camera", 4)),
    ),
    block("horizontalrule"),
    {
      ...block("list", block("listitem", text("Return", 3))),
      listType: "number",
      start: 3,
    },
  ),
};

describe("rich text compatibility", () => {
  it("keeps inline words together and excludes link destinations and formatting", () => {
    expect(richTextToPlaintext(document)).toBe(
      "A quiet place\n\nMorning light by the river.\n\nOne\nTwo\n\nMap\nCamera\n\nReturn",
    );
  });
  it("converts legacy text, formatting and lists to editable Markdown", () => {
    expect(richTextToMarkdown(document)).toBe(
      "## A quiet place\n\n**Morning** *light* by the [river](https://example.org/river).\n\n> One  \n> Two\n\n- `Map`\n- ~~Camera~~\n\n---\n\n3. ***Return***",
    );
    const html = renderToStaticMarkup(createElement(RenderRichText, { data: document }));
    expect(html).toContain("<h2>A quiet place</h2>");
    expect(html).toContain("<del>Camera</del>");
    expect(html).toContain('<a href="https://example.org/river">river</a>');
  });
  it("extracts text from Markdown, plain strings and empty introductions", () => {
    const source = markdownToRichText(
      "  # **Title**\n\n[The note](https://example.org) and ~~words~~.\n\n- *First*\n- Second  ",
    );
    expect(richTextToPlaintext(source)).toBe(
      "Title\n\nThe note and words.\n\nFirst\nSecond",
    );
    expect(richTextToMarkdown(source)).toBe(source.markdown);
    expect(richTextToPlaintext("A quiet note.")).toBe("A quiet note.");
    expect(richTextToPlaintext(null)).toBe("");
    expect(richTextToMarkdown({})).toBe("");
  });
  it("escapes literal Markdown in Lexical and omits raw HTML and unsafe links", () => {
    const literal = {
      root: block("root", block("paragraph", text("# A *literal* heading"))),
    };
    expect(richTextToPlaintext(markdownToRichText(richTextToMarkdown(literal)))).toBe(
      "# A *literal* heading",
    );
    const data = markdownToRichText(
      "<script>alert(1)</script>\n\n[link](javascript:alert)",
    );
    const html = renderToStaticMarkup(createElement(RenderRichText, { data }));
    expect(html).not.toMatch(/<script|javascript:/);
  });
});
