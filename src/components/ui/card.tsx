import type { ComponentProps, FC, ReactNode } from "react";
import { cn } from "~/lib/utils";

export const Card: FC<ComponentProps<"div">> = ({ className, ...props }) => (
  <div
    className={cn(
      "rounded-2xl border border-border bg-card text-card-foreground shadow-card",
      className,
    )}
    {...props}
  />
);

export const CardContent: FC<ComponentProps<"div">> = ({ className, ...props }) => (
  <div className={cn("p-4 sm:p-5", className)} {...props} />
);

export const CardTitle: FC<ComponentProps<"h2">> = ({ className, children, ...props }) => (
  <h2 className={cn("text-base font-bold", className)} {...props}>
    {children}
  </h2>
);

export const CardNote: FC<{ children: ReactNode }> = ({ children }) => (
  <Card>
    <CardContent className="text-sm text-muted-foreground">{children}</CardContent>
  </Card>
);
