"use client";

import { useState, type FC } from "react";
import { setRecognitionHiddenAction, takeBackRecognitionAction } from "~/actions/recognition";
import type { RecognitionBadge } from "~/core/ports/recognition";
import { useAction } from "~/lib/form";
import {
  RecognitionEditForm,
  type RecognitionEditing,
  type RecognitionSaved,
} from "../admin/recognitionEditForm";
import { ConfirmDialog, Dialog, DialogContent, DialogDescription, DialogTitle } from "../ui/dialog";
import { Menu, MenuContent, MenuItem, MoreButton } from "../ui/menu";
import { useFeedVisibility } from "./useFeedVisibility";

interface Props {
  editing: RecognitionEditing;
  badges: ReadonlyArray<RecognitionBadge>;
  hidden: boolean;
  onHiddenChange: (hidden: boolean) => void;
  onSaved: (saved: RecognitionSaved) => void;
  onTakenBack: () => void;
}

export const RecognitionMenu: FC<Props> = ({
  editing,
  badges,
  hidden,
  onHiddenChange,
  onSaved,
  onTakenBack,
}) => {
  const [dialog, setDialog] = useState<"edit" | "takeBack" | null>(null);

  const visibility = useFeedVisibility(
    setRecognitionHiddenAction,
    { id: editing.id },
    onHiddenChange,
  );

  const takeBack = useAction(takeBackRecognitionAction, {
    onSuccess: () => {
      setDialog(null);
      onTakenBack();
    },
  });

  const onOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setDialog(null);
    }
  };

  return (
    <>
      <Menu>
        <MoreButton label="Post actions" />
        <MenuContent>
          <MenuItem
            onSelect={() => {
              setDialog("edit");
            }}
          >
            Edit…
          </MenuItem>
          <MenuItem
            disabled={visibility.pending}
            onSelect={() => {
              visibility.setHidden(!hidden);
            }}
          >
            {hidden ? "Show in feed" : "Remove from feed"}
          </MenuItem>
          <MenuItem
            className="text-destructive"
            onSelect={() => {
              setDialog("takeBack");
            }}
          >
            Take back points…
          </MenuItem>
        </MenuContent>
      </Menu>

      <Dialog open={dialog === "edit"} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogTitle className="text-lg font-bold">Edit recognition</DialogTitle>
          <DialogDescription className="mt-1 mb-3 text-sm text-muted-foreground">
            Change the text, badges or links. To change points, take it back and publish a new one.
          </DialogDescription>
          <RecognitionEditForm
            badges={badges}
            editing={editing}
            onSaved={(saved) => {
              setDialog(null);
              onSaved(saved);
            }}
          />
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={dialog === "takeBack"}
        onOpenChange={onOpenChange}
        title="Take back points?"
        description={`${editing.recipientName} loses the ${String(editing.points)} points and any badges from this recognition, and it leaves the feed. This cannot be undone.`}
        confirmLabel="Take back points"
        pendingLabel="Taking back…"
        pending={takeBack.pending}
        error={takeBack.error}
        onConfirm={() => {
          takeBack.run({ id: editing.id });
        }}
      />
    </>
  );
};
