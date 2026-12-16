"use client";

import { BadgeX } from "lucide-react";
import { type FC, useState } from "react";
import { toast } from "sonner";
import { cn } from "~/lib/utils";
import { Button } from "../ui/button";
import { UnapproveDialog } from "./unapproveDialog";

interface Props {
  readonly proofId: string;
  readonly taskTitle: string;
  readonly points: number;
  readonly label: string;
  readonly className?: string;
  readonly onDone?: () => void;
}

export const UnapproveButton: FC<Props> = ({ label, className, onDone, ...proof }) => {
  const [open, setOpen] = useState(false);

  return (
    <UnapproveDialog
      {...proof}
      open={open}
      onOpenChange={setOpen}
      onDone={() => {
        setOpen(false);
        toast.success(`Unapproved "${proof.taskTitle}". The points were taken back.`);
        onDone?.();
      }}
      trigger={
        <Button
          variant="ghost"
          size="icon"
          title="Unapprove"
          aria-label={label}
          className={cn(
            "text-muted-foreground hover:bg-destructive-soft hover:text-destructive",
            className,
          )}
        >
          <BadgeX aria-hidden />
        </Button>
      }
    />
  );
};
