"use client";

import * as PopoverPrimitive from "@radix-ui/react-popover";
import type { ComponentProps } from "react";
import { cn } from "~/lib/utils";

export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;
export const PopoverClose = PopoverPrimitive.Close;

export function PopoverContent({
  className,
  align = "start",
  sideOffset = 8,
  ...props
}: ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        align={align}
        sideOffset={sideOffset}
        className={cn(
          "z-50 flex flex-col rounded-xl border border-border bg-card p-1 text-card-foreground shadow-card",
          className,
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}

export function MenuItem({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "min-h-11 w-full rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-muted disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
