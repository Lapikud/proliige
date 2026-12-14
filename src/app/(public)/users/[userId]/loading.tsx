import type { FC } from "react";
import { Skeleton } from "~/components/ui/feedback";

const Loading: FC = () => (
  <div className="flex flex-col gap-5 sm:gap-6" aria-busy="true">
    <span className="sr-only">Loading profile…</span>
    <div className="flex items-end justify-between gap-3">
      <Skeleton className="h-10 w-56 sm:h-12" />
      <Skeleton className="size-14 rounded-full" />
    </div>
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="flex flex-col gap-6 lg:col-span-7">
        <div className="grid grid-cols-3 gap-3">
          <Skeleton className="h-20 rounded-2xl" />
          <Skeleton className="h-20 rounded-2xl" />
          <Skeleton className="h-20 rounded-2xl" />
        </div>
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
      <div className="flex flex-col gap-6 lg:col-span-5">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    </div>
  </div>
);

export default Loading;
