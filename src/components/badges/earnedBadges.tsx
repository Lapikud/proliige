import Image from "next/image";
import type { FC } from "react";
import type { EarnedBadge } from "~/domain/feed";
import { cn } from "~/lib/utils";
import { BadgeChip } from "./badgeChip";

const compactLimit = 3;

interface Props {
  badges: ReadonlyArray<EarnedBadge>;
  compact?: boolean;
}

export const EarnedBadges: FC<Props> = ({ badges, compact = false }) => {
  if (badges.length === 0) {
    return null;
  }

  const shown = compact ? badges.slice(0, compactLimit) : badges;
  const hidden = badges.slice(shown.length);

  return (
    <ul
      aria-label="Badges"
      className={cn("flex list-none flex-wrap items-center p-0", compact ? "gap-1" : "gap-2")}
    >
      {shown.map((badge) => (
        <li key={badge.id} title={badge.label} className="flex">
          {compact && badge.imageUrl ? (
            <Image
              src={badge.imageUrl}
              alt={badge.label}
              width={20}
              height={20}
              unoptimized
              className="size-5 rounded-full object-cover"
            />
          ) : (
            <BadgeChip badge={badge} {...(compact && { className: "px-1.5 py-0" })} />
          )}
        </li>
      ))}
      {hidden.length > 0 && (
        <li
          title={hidden.map(({ label }) => label).join(", ")}
          className="text-xs text-muted-foreground"
        >
          +{hidden.length}
        </li>
      )}
    </ul>
  );
};
