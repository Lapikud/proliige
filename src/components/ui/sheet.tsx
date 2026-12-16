"use client";

import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "~/lib/utils";
import { DialogContent } from "./dialog";

const sheet = cva(
  "top-auto left-auto flex max-w-none translate-x-0 translate-y-0 flex-col gap-4 overflow-y-auto p-4 sm:p-6",
  {
    variants: {
      side: {
        right:
          "inset-y-0 right-0 w-full rounded-none border-y-0 border-r-0 data-[state=open]:animate-in data-[state=open]:slide-in-from-right motion-reduce:animate-none sm:w-lg sm:rounded-l-2xl",
        bottom:
          "inset-x-0 bottom-0 max-h-[85dvh] w-full rounded-b-none border-x-0 border-b-0 pb-[max(1rem,env(safe-area-inset-bottom))] data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom motion-reduce:animate-none",
      },
    },
  },
);

export const SheetContent = ({
  side,
  className,
  ...props
}: ComponentProps<typeof DialogContent> & Required<VariantProps<typeof sheet>>) => (
  <DialogContent className={cn(sheet({ side }), className)} {...props} />
);
