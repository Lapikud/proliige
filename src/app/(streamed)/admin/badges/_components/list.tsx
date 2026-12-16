import { Medal } from "lucide-react";
import Image from "next/image";
import type { FC } from "react";
import type { RecognitionBadge } from "~/core/ports/recognition";
import { Card } from "~/components/ui/card";
import { EmptyState } from "~/components/ui/feedback";

export const BadgeList: FC<{ badges: ReadonlyArray<RecognitionBadge> }> = ({ badges }) =>
  badges.length === 0 ? (
    <EmptyState
      title="No badges yet"
      description="Add a badge to offer it when recognizing a contribution."
    />
  ) : (
    <Card>
      <ul
        aria-label="Saved badges"
        className="grid list-none gap-x-6 gap-y-4 p-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {badges.map((badge) => (
          <li key={badge.id} className="flex items-center gap-3">
            {badge.imageUrl ? (
              <Image
                src={badge.imageUrl}
                alt=""
                width={40}
                height={40}
                unoptimized
                className="size-10 shrink-0 rounded-full object-cover"
              />
            ) : (
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-ink">
                <Medal className="size-5" aria-hidden />
              </span>
            )}
            <span className="min-w-0 flex-1 font-bold wrap-break-word">{badge.label}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
