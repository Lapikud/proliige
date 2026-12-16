import { toast } from "sonner";
import { undoApprovalAction } from "~/actions/review";

export function undoApproval(proofIds: Array<string>): void {
  undoApprovalAction({ proofIds }).then(
    (result) => {
      if (!result.ok) {
        toast.error(result.error);

        return;
      }

      if (result.data.undoneIds.length > 0) {
        toast.success(`${result.data.undoneIds.length} back in the pending queue.`);
      }

      if (result.data.failedIds.length > 0) {
        toast.error(`${result.data.failedIds.length} approvals could not be undone.`);
      }
    },
    () => {
      toast.error("Could not undo. Please refresh and try again.");
    },
  );
}

export function approvedToast(message: string, proofIds: Array<string>): void {
  toast.success(message, {
    duration: 10_000,
    action: {
      label: "Undo",
      onClick: () => {
        undoApproval(proofIds);
      },
    },
  });
}
