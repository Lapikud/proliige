import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PhotoViewer } from "~/components/proof/photoViewer";

describe("photo viewer", () => {
  it.each([
    {
      index: 0,
      previous: false,
      next: true,
    },
    {
      index: 1,
      previous: true,
      next: true,
    },
    {
      index: 2,
      previous: true,
      next: false,
    },
  ])(
    "shows the selected photo and valid navigation at index $index",
    ({ index, previous, next }) => {
      const html = renderToStaticMarkup(
        createElement(PhotoViewer, {
          index,
          urls: ["/photo/1", "/photo/2", "/photo/3"],
          alt: "Proof photos",
          onIndexChange: () => undefined,
        }),
      );

      expect(html).toContain(`src="/photo/${index + 1}"`);
      expect(html).toContain(`alt="Proof photos (${index + 1} of 3)"`);
      expect(html.includes('aria-label="Previous photo"')).toBe(previous);
      expect(html.includes('aria-label="Next photo"')).toBe(next);
    },
  );
});
