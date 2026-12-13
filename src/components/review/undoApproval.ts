import { toast } from "sonner";
import { undoApprovalAction } from "~/actions/review";

export function undoApproval(proofIds: Array<string>): void {
  undoApprovalAction({ proofIds }).then(
    (result) => {
      if (result.ok) toast.success("Undone. Back in the pending queue.");
      else toast.error(result.error);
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
