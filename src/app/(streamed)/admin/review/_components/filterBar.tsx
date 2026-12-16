"use client";

import { useRouter } from "next/navigation";
import { type FC, useEffect, useRef, useState, useTransition } from "react";
import { reviewFilters, reviewHref, type ReviewView } from "~/lib/reviewFilters";
import { FilterBar } from "~/components/ui/filterBar";

interface Props {
  readonly categories: ReadonlyArray<string>;
  readonly query: string;
  readonly view: ReviewView;
}

export const ReviewFilterBar: FC<Props> = ({ categories, query, view }) => {
  const router = useRouter();
  const [value, setValue] = useState(query);
  const sent = useRef(query);
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (value.trim() === query) {
      return undefined;
    }

    const cleared = query === "" && sent.current === value.trim();

    const timer = setTimeout(
      () => {
        if (cleared) {
          sent.current = "";
          setValue("");

          return;
        }

        sent.current = value.trim();

        startTransition(() => {
          router.replace(reviewHref(value, view), { scroll: false });
        });
      },
      cleared ? 0 : 250,
    );

    return () => {
      clearTimeout(timer);
    };
  }, [query, router, value, view]);

  return (
    <FilterBar
      label="Search proofs"
      query={value}
      filters={reviewFilters(categories)}
      onQueryChange={setValue}
      sticky={false}
      className="w-full lg:w-auto lg:max-w-xl lg:flex-1"
    />
  );
};
