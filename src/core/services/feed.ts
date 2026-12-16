import { feedConfig } from "~/config/feed";
import { notFound } from "~/domain/errors";
import type { FeedCursor, FeedEntry, FeedPage } from "~/domain/feed";
import { userCanModeratePosts, userCanViewFeed } from "~/domain/rules";
import { guard } from "../guard";
import type { FeedRepository } from "../ports/feed";
import { photoUrl } from "~/domain/photo";

interface Deps {
  readonly feed: FeedRepository;
}

interface ListFeedInput {
  readonly cursor: FeedCursor | null;
  readonly limit?: number | undefined;
  readonly categoryId?: string | null;
  readonly authorId?: string | null;
  readonly includeExcludedAuthor?: boolean;
}

export function createFeedService({ feed }: Deps) {
  return {
    listFeed: guard(userCanViewFeed, async (user, input: ListFeedInput): Promise<FeedPage> => {
      const page = await feed.listFeed({
        cursor: input.cursor,
        limit: Math.min(input.limit ?? feedConfig.feedPageSize, feedConfig.feedMaxPageSize),
        categoryId: input.categoryId ?? null,
        authorId: input.authorId ?? null,
        includeExcludedAuthor: Boolean(input.includeExcludedAuthor && input.authorId),
        includeHidden: (user !== null && input.authorId === user.id) || userCanModeratePosts(user),
        viewerId: user?.id ?? null,
      });

      return {
        nextCursor: page.nextCursor,
        entries: page.entries.map((item) => withPhotoUrls(item)),
      };
    }),

    getPost: guard(userCanViewFeed, async (user, postId: string): Promise<FeedEntry> => {
      const {
        entries: [entry],
      } = await feed.listFeed({
        postId,
        cursor: null,
        limit: 1,
        includeExcludedAuthor: true,
        includeHidden: true,
        viewerId: user?.id ?? null,
      });

      const visible =
        entry !== undefined &&
        (entry.offFeed === null || entry.user.id === user?.id || userCanModeratePosts(user));

      if (!visible) {
        throw notFound("That post is no longer available.");
      }

      return withPhotoUrls(entry);
    }),
  };
}

function withPhotoUrls({
  photoIds,
  ...entry
}: Awaited<ReturnType<FeedRepository["listFeed"]>>["entries"][number]): FeedEntry {
  return {
    ...entry,
    photoUrls: photoIds.map((photoId) => photoUrl(entry.proofId, photoId)),
  };
}
