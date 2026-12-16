import { ExternalLink } from "lucide-react";
import type { FC } from "react";
import type { FeedEntryView } from "~/lib/feedView";
import { Time } from "../ui/time";
import { BadgeChip } from "../badges/badgeChip";

export const RecognitionSubtitle: FC<{ entry: FeedEntryView }> = ({ entry }) => (
  <>
    Recognized by {entry.reviewer?.displayName ?? "a reviewer"} · <Time value={entry.approvedAt} />
  </>
);

export const RecognitionExtras: FC<{ entry: FeedEntryView }> = ({ entry }) => (
  <>
    {!!entry.badges?.length && (
      <ul aria-label="Earned badges" className="mt-3 flex list-none flex-wrap gap-2 p-0">
        {entry.badges.map((badge) => (
          <li key={badge.id}>
            <BadgeChip badge={badge} />
          </li>
        ))}
      </ul>
    )}
    {!!entry.achievementLinks?.length && (
      <ul
        aria-label="Achievement evidence"
        className="mt-3 flex list-none flex-col gap-2 border-t border-border pt-3"
      >
        {entry.achievementLinks.map((link) => (
          <li key={`${link.title}-${link.url}`}>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-bold text-brand-ink underline underline-offset-4"
            >
              {link.title}
              <ExternalLink aria-hidden="true" className="size-3" />
            </a>
          </li>
        ))}
      </ul>
    )}
  </>
);
