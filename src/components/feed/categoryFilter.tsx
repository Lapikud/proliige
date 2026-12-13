import Link from "next/link";
import type { FC } from "react";
import { recognitionFilter } from "~/domain/feed";
import type { Category } from "~/domain/task";
import { cn } from "~/lib/utils";

interface Props {
  categories: ReadonlyArray<Category>;
  current: string | null;
  keep?: Record<string, string>;
}

export const CategoryFilter: FC<Props> = ({ categories, current, keep = {} }) => {
  if (categories.length === 0) {
    return null;
  }
  const href = (category: string | null) => {
    const params = new URLSearchParams({
      ...keep,
      ...(category ? { category } : {}),
    }).toString();

    return params ? `/?${params}` : "/";
  };
  const options = [
    {
      id: null,
      name: "All",
    },
    ...categories,
    {
      id: recognitionFilter,
      name: "Recognitions",
    },
  ];

  return (
    <nav aria-label="Filter by category">
      <ul className="flex [scrollbar-width:none] list-none gap-2 overflow-x-auto [mask-image:linear-gradient(to_right,black_calc(100%-1.5rem),transparent)] p-0 pr-6 pb-1">
        {options.map(({ id, name }) => {
          const active = id === current;

          return (
            <li key={id ?? "all"} className="shrink-0">
              <Link
                href={href(id)}
                scroll={false}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full border px-3.5 text-sm font-bold",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-input hover:text-foreground",
                )}
              >
                {name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
