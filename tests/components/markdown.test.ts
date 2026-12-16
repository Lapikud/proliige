import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Markdown } from "~/components/ui/markdown";

const render = (source: string) => renderToStaticMarkup(createElement(Markdown, { source }));

describe("text written by users", () => {
  it.each([
    ["a script link", "[x](javascript:alert(1))"],
    ["a link inside the app", "[x](/admin)"],
    ["raw HTML", '<a href="https://example.com">x</a>'],
    ["a remote picture", "![x](https://example.com/track.png)"],
  ])("does not turn %s into an element", (_name, source) => {
    expect(render(source)).not.toMatch(/<(a|img)\b/);
  });

  it("keeps single line breaks", () => {
    expect(render("one\ntwo")).toContain("<br/>");
  });
});
