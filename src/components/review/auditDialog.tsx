import type { FC, ReactNode } from "react";
import { UserAvatar } from "../ui/avatar";
import {
  Dialog,
  DialogCloseButton,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../ui/dialog";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  person: string;
  title: string;
  description: string;
  idLabel: string;
  id: string;
  children: ReactNode;
}

export const AuditDialog: FC<Props> = ({
  open,
  onOpenChange,
  person,
  title,
  description,
  idLabel,
  id,
  children,
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[min(90dvh,800px)] overflow-y-auto">
      <header className="flex items-start gap-3">
        <UserAvatar name={person} className="size-11 shrink-0" />
        <div className="min-w-0 flex-1">
          <DialogTitle className="text-lg font-bold">{title}</DialogTitle>
          <DialogDescription className="mt-1">{description}</DialogDescription>
        </div>
        <DialogCloseButton />
      </header>

      {children}

      <p className="mt-5 border-t border-border pt-3 text-xs text-muted-foreground">
        {idLabel}: <code className="break-all">{id}</code>
      </p>
    </DialogContent>
  </Dialog>
);

export const AuditField: FC<{ label: string; children: ReactNode }> = ({ label, children }) => (
  <div className="min-w-0">
    <dt className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{label}</dt>
    <dd className="mt-1 wrap-break-word">{children}</dd>
  </div>
);

export const AuditSection: FC<{ title: string; children: ReactNode }> = ({ title, children }) => (
  <section className="mt-5">
    <h3 className="mb-2 text-sm font-bold">{title}</h3>
    {children}
  </section>
);
