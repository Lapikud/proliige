"use client";

import { Pin } from "lucide-react";
import type { FC } from "react";
import { cn } from "~/lib/utils";
import { Button } from "../ui/button";
import { usePinnedTimes } from "./usePinnedTimes";

interface Props {
  taskId: string;
  title: string;
  pinned: boolean;
}

export const PinButton: FC<Props> = ({ taskId, title, pinned }) => {
  const pin = usePinnedTimes(taskId);

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn("shrink-0", pinned ? "text-brand-ink" : "text-muted-foreground")}
      aria-pressed={pinned}
      aria-label={`Pin ${title}`}
      title={pinned ? "Unpin" : "Pin"}
      disabled={pin.pending}
      onClick={() => {
        pin.setTimes(pinned ? 0 : 1);
      }}
    >
      <Pin className={cn(pinned && "fill-current")} aria-hidden />
    </Button>
  );
};
