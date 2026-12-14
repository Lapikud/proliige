import type { FC } from "react";
import { Skeleton } from "~/components/ui/feedback";
import styles from "./reviewLayout.module.css";

const Loading: FC = () => (
  <div className="flex flex-col gap-5 sm:gap-6" aria-busy="true">
    <span className="sr-only">Loading reviews…</span>
    <Skeleton className="h-10 w-48 sm:h-12" />
    <div className={`${styles.columns} grid grid-cols-1 gap-6`}>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-11 w-72" />
        <Skeleton className="h-72 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-11 w-full" />
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-16 w-full" />
        ))}
      </div>
    </div>
  </div>
);

export default Loading;
