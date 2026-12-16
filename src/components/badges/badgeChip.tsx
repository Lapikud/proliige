import Image from "next/image";
import type { FC } from "react";
import type { EarnedBadge } from "~/domain/feed";
import { Badge } from "../ui/badge";

interface Props {
  readonly badge: Pick<EarnedBadge, "label" | "imageUrl">;
  readonly className?: string;
}

export const BadgeChip: FC<Props> = ({ badge, className = "gap-1.5" }) => (
  <Badge variant="brand" className={className}>
    {badge.imageUrl && (
      <Image
        src={badge.imageUrl}
        alt=""
        width={16}
        height={16}
        unoptimized
        className="size-4 rounded-full object-cover"
      />
    )}
    {badge.label}
  </Badge>
);
