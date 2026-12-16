import { z } from "zod";
import { toFeedEntryView } from "~/lib/feedView";
import { decodeFeedCursor, encodeFeedCursor, readFeedCategory } from "~/domain/feed";
import { feedService } from "~/infra";
import { route } from "~/lib/http";
import { getUser } from "~/lib/user";

export const GET = route(async (request) => {
  const { searchParams } = new URL(request.url);
  const limit = z.coerce.number().int().positive().safeParse(searchParams.get("limit"));

  const page = await feedService.listFeed(await getUser(), {
    cursor: decodeFeedCursor(searchParams.get("cursor")),
    limit: limit.data,
    categoryId: readFeedCategory(searchParams.get("category")),
  });

  return Response.json({
    entries: page.entries.map((item) => toFeedEntryView(item)),
    nextCursor: page.nextCursor && encodeFeedCursor(page.nextCursor),
  });
});
