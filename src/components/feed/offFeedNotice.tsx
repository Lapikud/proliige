import { EyeOff } from "lucide-react";
import type { FC } from "react";

export const OffFeedNotice: FC<{ removed: boolean }> = ({ removed }) => (
  <p className="flex items-center gap-2 border-b border-border px-4 py-2 text-xs font-semibold text-muted-foreground">
    <EyeOff className="size-3.5 shrink-0" aria-hidden />
    {removed ? "Removed from the feed." : "Its task is kept off the feed."} Only admins see it.
  </p>
);
