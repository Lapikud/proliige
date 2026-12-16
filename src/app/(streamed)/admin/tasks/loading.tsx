import type { FC } from "react";
import { Skeleton } from "~/components/ui/feedback";

const Loading: FC = () => (
  <div className="flex flex-col gap-5 sm:gap-6" aria-busy="true">
    <span className="sr-only">Loading tasks…</span>
    <Skeleton className="h-10 w-56 sm:h-12" />
    <Skeleton className="h-11 w-full" />
    {Array.from({ length: 3 }, (_, index) => (
      <Skeleton key={index} className="h-40 w-full rounded-2xl" />
    ))}
  </div>
);

export default Loading;
