import { useRouter } from "next/navigation";
import { setPinnedTimesAction } from "~/actions/task";
import { errorToast } from "~/lib/errorToast";
import { useAction } from "~/lib/form";

export function usePinnedTimes(taskId: string) {
  const router = useRouter();

  const { run, pending } = useAction(setPinnedTimesAction, {
    onSuccess: () => {
      router.refresh();
    },
    onError: errorToast,
  });

  const setTimes = (times: number) => {
    run({
      taskId,
      times,
    });
  };

  return {
    setTimes,
    pending,
  };
}
