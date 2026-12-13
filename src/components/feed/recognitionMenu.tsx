"use client";

import { Ellipsis } from "lucide-react";
import { useState, type FC } from "react";
import { toast } from "sonner";
import { setRecognitionHiddenAction, takeBackRecognitionAction } from "~/actions/recognition";
import type { RecognitionBadge } from "~/core/ports/recognition";
import { useAction } from "~/lib/form";
import {
  RecognitionForm,
  type RecognitionEditing,
  type RecognitionSaved,
} from "../admin/recognitionForm";
import { Button } from "../ui/button";
import { ConfirmDialog, Dialog, DialogContent, DialogDescription, DialogTitle } from "../ui/dialog";
import { MenuItem, Popover, PopoverContent, PopoverTrigger } from "../ui/popover";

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
  const [menuOpen, setMenuOpen] = useState(false);
  const [dialog, setDialog] = useState<"edit" | "takeBack" | null>(null);
  const visibility = useAction(setRecognitionHiddenAction, {
    onSuccess: (_data, input) => {
      onHiddenChange(input.hidden);
      if (input.hidden) {
        toast("Removed from the feed.", {
          action: {
            label: "Undo",
            onClick: () => {
              visibility.run({
                id: editing.id,
                hidden: false,
              });
            },
          },
        });
      }
    },
    onError: (message) => {
      toast.error(message);
    },
  });
  const takeBack = useAction(takeBackRecognitionAction, {
    onSuccess: () => {
      setDialog(null);
      onTakenBack();
    },
  });
  const open = (next: "edit" | "takeBack") => {
    setMenuOpen(false);
    setDialog(next);
  };
  const onOpenChange = (isOpen: boolean) => {
    if (!isOpen) setDialog(null);
  };

  return (
    <>
      <Popover open={menuOpen} onOpenChange={setMenuOpen}>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Post actions" title="Post actions">
            <Ellipsis aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="min-w-48">
          <MenuItem
            onClick={() => {
              open("edit");
            }}
          >
            Edit…
          </MenuItem>
          <MenuItem
            disabled={visibility.pending}
            onClick={() => {
              setMenuOpen(false);
              visibility.run({
                id: editing.id,
                hidden: !hidden,
              });
            }}
          >
            {hidden ? "Show in feed" : "Remove from feed"}
          </MenuItem>
          <MenuItem
            className="text-destructive"
            onClick={() => {
              open("takeBack");
            }}
          >
            Take back points…
          </MenuItem>
        </PopoverContent>
      </Popover>

      <Dialog open={dialog === "edit"} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogTitle className="text-lg font-bold">Edit recognition</DialogTitle>
          <DialogDescription className="mt-1 mb-3 text-sm text-muted-foreground">
            Change the text, badges or links. The points stay as they are.
          </DialogDescription>
          <RecognitionForm
            recipients={[]}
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
