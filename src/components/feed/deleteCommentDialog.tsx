import type { FC } from "react";
import { ConfirmDialog } from "../ui/dialog";

interface Props {
  open: boolean;
  pending: boolean;
  error: string | null;
  onDismiss: () => void;
  onConfirm: () => void;
  onClosed: () => void;
}

export const DeleteCommentDialog: FC<Props> = ({
  open,
  pending,
  error,
  onDismiss,
  onConfirm,
  onClosed,
}) => (
  <ConfirmDialog
    open={open}
    onOpenChange={(nextOpen) => {
      if (!nextOpen) {
        onDismiss();
      }
    }}
    title="Delete comment?"
    description="This comment will be removed for everyone. It cannot be undone."
    confirmLabel="Delete"
    pendingLabel="Deleting…"
    pending={pending}
    error={error}
    onConfirm={onConfirm}
    onClosed={onClosed}
  />
);
