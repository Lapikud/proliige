"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useRef, type ComponentProps, type ReactNode } from "react";
import { cn } from "~/lib/utils";
import { Button } from "./button";
import { ErrorState } from "./feedback";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;
export const DialogTitle = DialogPrimitive.Title;
export const DialogDescription = DialogPrimitive.Description;

export function DialogContent({
  className,
  onOpenAutoFocus,
  onCloseAutoFocus,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content>) {
  const openedFrom = useRef<Element | null>(null);

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-foreground/60" />
      <DialogPrimitive.Content
        className={cn(
          "fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-card",
          className,
        )}
        onOpenAutoFocus={(event) => {
          openedFrom.current = document.activeElement;
          onOpenAutoFocus?.(event);
        }}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event);

          if (!event.defaultPrevented && openedFrom.current instanceof HTMLElement) {
            openedFrom.current.focus();
          }
        }}
        {...props}
      />
    </DialogPrimitive.Portal>
  );
}

export const DialogCloseButton = () => (
  <DialogClose asChild>
    <Button
      type="button"
      size="icon"
      variant="ghost"
      className="-mt-2 -mr-2 shrink-0"
      aria-label="Close"
      title="Close"
    >
      <X aria-hidden />
    </Button>
  </DialogClose>
);

export const DialogCancel = (props: Pick<ComponentProps<"button">, "ref" | "disabled">) => (
  <DialogClose asChild>
    <Button type="button" variant="outline" {...props}>
      Cancel
    </Button>
  </DialogClose>
);

export function DialogHeader({
  title,
  description,
  className,
}: {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly className?: string;
}) {
  return (
    <header className={cn("flex items-start justify-between gap-4", className)}>
      <div className="flex flex-col gap-1">
        <DialogTitle className="text-lg font-bold text-card-foreground">{title}</DialogTitle>
        {description && (
          <DialogDescription className="text-sm text-muted-foreground">
            {description}
          </DialogDescription>
        )}
      </div>
      <DialogCloseButton />
    </header>
  );
}

interface ConfirmDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: string;
  readonly description: ReactNode;
  readonly confirmLabel: string;
  readonly pendingLabel: string;
  readonly pending: boolean;
  readonly error?: string | null;
  readonly onConfirm: () => void;
  readonly onClosed?: () => void;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  pendingLabel,
  pending,
  error,
  onConfirm,
  onClosed,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        role="alertdialog"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          cancelRef.current?.focus();
        }}
        onCloseAutoFocus={(event) => {
          if (!onClosed) {
            return;
          }

          event.preventDefault();
          onClosed();
        }}
        onInteractOutside={(event) => {
          event.preventDefault();
        }}
        onEscapeKeyDown={(event) => {
          if (pending) {
            event.preventDefault();
          }
        }}
      >
        <DialogTitle className="text-lg font-bold">{title}</DialogTitle>
        <DialogDescription className="mt-2 text-sm text-muted-foreground">
          {description}
        </DialogDescription>
        {error && (
          <div className="mt-4">
            <ErrorState description={error} />
          </div>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <DialogCancel ref={cancelRef} disabled={pending} />
          <Button type="button" variant="danger" pending={pending} onClick={onConfirm}>
            {pending ? pendingLabel : confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
