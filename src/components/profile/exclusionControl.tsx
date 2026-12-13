"use client";

import { Ellipsis } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FC } from "react";
import { setUserExcludedAction } from "~/actions/user";
import { useAction } from "~/lib/form";
import { Button } from "../ui/button";
import { ErrorState } from "../ui/feedback";
import { MenuItem, Popover, PopoverContent, PopoverTrigger } from "../ui/popover";

interface Props {
  userId: string;
  excluded: boolean;
}

export const ExclusionControl: FC<Props> = ({ userId, excluded }) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const exclusion = useAction(setUserExcludedAction, {
    onSuccess: () => {
      setOpen(false);
      router.refresh();
    },
  });
  let actionLabel: string;
  if (exclusion.pending) {
    actionLabel = "Saving…";
  } else if (excluded) {
    actionLabel = "Restore to public views";
  } else {
    actionLabel = "Exclude from public views";
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Profile actions" title="Profile actions">
            <Ellipsis aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="min-w-56">
          <MenuItem
            disabled={exclusion.pending}
            onClick={() => {
              exclusion.run({
                userId,
                excluded: !excluded,
              });
            }}
          >
            {actionLabel}
          </MenuItem>
        </PopoverContent>
      </Popover>
      {exclusion.error && <ErrorState description={exclusion.error} />}
    </div>
  );
};
