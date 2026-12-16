"use client";

import { useRouter } from "next/navigation";
import type { FC } from "react";
import { setUserExcludedAction } from "~/actions/user";
import { useAction } from "~/lib/form";
import { ErrorState } from "~/components/ui/feedback";
import { Menu, MenuContent, MenuItem, MoreButton } from "~/components/ui/menu";

interface Props {
  userId: string;
  excluded: boolean;
}

export const ExclusionControl: FC<Props> = ({ userId, excluded }) => {
  const router = useRouter();

  const exclusion = useAction(setUserExcludedAction, {
    onSuccess: () => {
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
      <Menu>
        <MoreButton label="Profile actions" />
        <MenuContent>
          <MenuItem
            disabled={exclusion.pending}
            onSelect={() => {
              exclusion.run({
                userId,
                excluded: !excluded,
              });
            }}
          >
            {actionLabel}
          </MenuItem>
        </MenuContent>
      </Menu>
      {exclusion.error && <ErrorState description={exclusion.error} />}
    </div>
  );
};
