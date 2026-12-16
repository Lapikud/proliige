import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { FC, ReactNode } from "react";
import { cn } from "~/lib/utils";

interface Props {
  title: string;
  description?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}

export const Page: FC<Props> = ({ title, description, back, actions, className, children }) => (
  <div className={cn("flex flex-col gap-5 sm:gap-6", className)}>
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-1">
          {back && (
            <Link
              href={back.href}
              aria-label={`Back to ${back.label}`}
              title={`Back to ${back.label}`}
              className="-my-2 -ml-3 inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ChevronLeft className="size-6" aria-hidden />
            </Link>
          )}
          <h1 className="font-heading text-2xl font-bold tracking-wide uppercase sm:text-4xl">
            {title}
          </h1>
        </div>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions}
    </header>
    {children}
  </div>
);
