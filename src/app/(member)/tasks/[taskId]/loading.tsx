import type { FC } from "react";
import { Skeleton } from "~/components/ui/feedback";

const Loading: FC = () => (
  <div className="flex flex-col gap-4" aria-busy="true">
    <span className="sr-only">Loading task…</span>
    <div className="flex items-center justify-between">
      <Skeleton className="h-11 w-20" />
      <Skeleton className="h-8 w-20" />
    </div>
    <Skeleton className="h-40 w-full rounded-2xl" />
    <Skeleton className="h-64 w-full rounded-2xl" />
  </div>
);

export default Loading;
