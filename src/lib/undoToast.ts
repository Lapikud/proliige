import { toast } from "sonner";
import type { ActionResult } from "~/lib/action";

export function undoToast(
  message: string,
  undo: () => Promise<ActionResult<unknown>>,
  undone: string,
) {
  toast(message, {
    duration: 10_000,
    action: {
      label: "Undo",
      onClick: () => {
        undo().then(
          (result) => {
            if (result.ok) {
              toast.success(undone);
            } else {
              toast.error(result.error);
            }
          },
          () => {
            toast.error("Could not undo. Please refresh and try again.");
          },
        );
      },
    },
  });
}
