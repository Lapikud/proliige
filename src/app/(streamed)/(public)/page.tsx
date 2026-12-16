import type { Metadata } from "next";
import type { FC } from "react";
import { CategoryFilter } from "./_components/categoryFilter";
import { FeedList } from "~/components/feed/list";
import { toFeedEntryView } from "~/lib/feedView";
import { LeaderboardPanel } from "./_components/leaderboard/panel";
import { leaderboardPeriod } from "./_components/leaderboard/periodToggle";
import { LeaderboardStories } from "./_components/leaderboard/stories";
import { encodeFeedCursor, readFeedCategory, recognitionFilter } from "~/domain/feed";
import { userCanModeratePosts, userCanReactToProofs } from "~/domain/rules";
import { categoryService, feedService, leaderboardService, recognitionService } from "~/infra";
import { getUser } from "~/lib/user";
import { startOfMonthInTallinn } from "~/lib/utils";

export const metadata: Metadata = { title: "Feed" };

const HomePage: FC<PageProps<"/">> = async ({ searchParams }) => {
  const { category, period: periodParam } = await searchParams;
  const categoryId = readFeedCategory(category);
  const period = leaderboardPeriod(periodParam);
  const user = await getUser();

  const canModerate = userCanModeratePosts(user);

  const [page, ranking, categories, [leader], badges] = await Promise.all([
    feedService.listFeed(user, {
      cursor: null,
      categoryId,
    }),
    leaderboardService.listLeaderboard(user, {
      limit: 10,
      since: period === "month" ? startOfMonthInTallinn() : null,
    }),
    categoryService.listFeedCategories(user),
    leaderboardService.listLeaderboard(user, { limit: 1 }),
    canModerate ? recognitionService.listBadges(user) : [],
  ]);

  const currentUserId = user?.id ?? null;

  const leaderboard = {
    rows: ranking,
    currentUserId,
    leaderId: leader && leader.totalPoints > 0 ? leader.user.id : null,
    period,
    ...(categoryId && { keep: { category: categoryId } }),
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:gap-10">
      <h1 className="sr-only">Feed and leaderboard</h1>

      <aside aria-label="Leaderboard" className="hidden lg:col-span-4 lg:block">
        <div className="sticky top-[calc(var(--nav-h)+1.5rem)]">
          <LeaderboardPanel {...leaderboard} />
        </div>
      </aside>

      <section
        aria-label="Feed"
        className="mx-auto flex w-full max-w-xl min-w-0 flex-col gap-2 lg:col-span-8 lg:gap-5"
      >
        <div className="lg:hidden">
          <LeaderboardStories {...leaderboard} />
        </div>
        <CategoryFilter
          categories={categories}
          current={categoryId}
          {...(period === "month" && { keep: { period } })}
        />
        <FeedList
          key={categoryId ?? "all"}
          initialEntries={page.entries.map((item) => toFeedEntryView(item))}
          initialCursor={page.nextCursor && encodeFeedCursor(page.nextCursor)}
          canReact={userCanReactToProofs(user)}
          canModerate={canModerate}
          badges={badges}
          viewerId={currentUserId}
          leaderId={leaderboard.leaderId}
          categoryId={categoryId}
          categoryName={nameOfCategory(categoryId, categories)}
        />
      </section>
    </div>
  );
};

function nameOfCategory(
  categoryId: string | null,
  categories: ReadonlyArray<{ id: string; name: string }>,
): string | null {
  if (categoryId === recognitionFilter) {
    return "Recognitions";
  }

  return categories.find(({ id }) => id === categoryId)?.name ?? null;
}

export default HomePage;
