import { describe, expect, it } from "vitest";
import { formatLinks, parseLinks } from "~/lib/achievementLinks";

const siteA = "https://a.example";

describe("achievement links", () => {
  it("reads commas, new lines, markdown links and title|url", () => {
    expect(
      parseLinks("https://a.example, [Recap](https://b.example)\nSlides|https://c.example"),
    ).toEqual([
      {
        title: siteA,
        url: siteA,
      },
      {
        title: "Recap",
        url: "https://b.example",
      },
      {
        title: "Slides",
        url: "https://c.example",
      },
    ]);
  });

  it("gives back the same links after formatting them for editing", () => {
    const links = [
      {
        title: siteA,
        url: siteA,
      },
      {
        title: "Recap, part 1",
        url: "https://b.example/recap",
      },
      {
        title: "Notes [draft]",
        url: "https://c.example",
      },
    ];

    expect(parseLinks(formatLinks(links))).toEqual(links);
  });
});
