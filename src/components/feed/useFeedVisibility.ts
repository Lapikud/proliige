import { toast } from "sonner";
import type { ActionResult } from "~/lib/action";
import { errorToast } from "~/lib/errorToast";
import { useAction } from "~/lib/form";

export function useFeedVisibility<Target extends object>(
  action: (input: Target & { hidden: boolean }) => Promise<ActionResult>,
  target: Target,
  onHiddenChange: (hidden: boolean) => void,
) {
  const { run, pending } = useAction(action, {
    onSuccess: (_data, { hidden }) => {
      onHiddenChange(hidden);

      if (hidden) {
        toast("Removed from the feed.", {
          action: {
            label: "Undo",
            onClick: () => {
              setHidden(false);
            },
          },
        });
      }
    },
    onError: errorToast,
  });

  function setHidden(hidden: boolean) {
    run({
      ...target,
      hidden,
    });
  }

  return {
    setHidden,
    pending,
  };
}
