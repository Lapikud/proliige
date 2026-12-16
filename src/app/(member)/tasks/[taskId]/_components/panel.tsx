"use client";

import { Check, Clock, Lock, RotateCcw } from "lucide-react";
import Link from "next/link";
import { type FC, type ReactNode, useState } from "react";
import type { ProofStatus } from "~/domain/proof";
import type { PublicUserView } from "~/domain/user";
import { cn } from "~/lib/utils";
import { Button } from "~/components/ui/button";
import { ProofForm } from "~/components/proof/form";

interface Props {
  taskId: string;
  points: number;
  photoRequired: boolean;
  photoInstructions: string | null;
  textRequired: boolean;
  reviewers: ReadonlyArray<PublicUserView>;
  rejection: { reason: string | null } | null;
  status: ProofStatus | null;
  unavailable: string | null;
}

export const ProofPanel: FC<Props> = ({ status, unavailable, rejection, ...form }) => {
  const [submitted, setSubmitted] = useState(false);

  if (submitted || status === "pending") {
    return (
      <StatePanel
        icon={<Clock aria-hidden />}
        title="Awaiting review"
        className="bg-brand-soft"
        action={{
          href: "/proofs",
          label: "See my proofs",
        }}
      >
        You will be notified either way. Your profile shows who is reviewing it.
      </StatePanel>
    );
  }

  if (status === "approved") {
    return (
      <StatePanel
        icon={<Check aria-hidden />}
        title={`Done, +${form.points} pts`}
        className="bg-success-soft"
        action={{
          href: "/tasks",
          label: "Browse open tasks",
        }}
      >
        Your points have been awarded.
      </StatePanel>
    );
  }

  if (unavailable) {
    return (
      <StatePanel
        icon={<Lock aria-hidden />}
        title="Not available right now"
        action={{
          href: "/tasks",
          label: "Browse open tasks",
        }}
      >
        {unavailable}
      </StatePanel>
    );
  }

  return (
    <>
      {rejection && (
        <section className="flex items-start gap-3 rounded-2xl border border-border bg-destructive-soft p-4 shadow-card sm:p-5">
          <RotateCcw className="mt-0.5 size-5 shrink-0" aria-hidden />
          <div className="min-w-0">
            <h2 className="font-bold text-foreground">Your last proof was not approved</h2>
            <p className="text-sm whitespace-pre-wrap text-foreground/80">
              {rejection.reason ?? "The reviewer left no reason."} Fix it and submit again below.
            </p>
          </div>
        </section>
      )}
      <ProofForm
        {...form}
        onSubmitted={() => {
          setSubmitted(true);
        }}
      />
    </>
  );
};

interface StatePanelProps {
  icon: ReactNode;
  title: string;
  action: { href: string; label: string };
  className?: string;
  children: ReactNode;
}

const StatePanel: FC<StatePanelProps> = ({ icon, title, action, className, children }) => (
  <section
    className={cn(
      "flex flex-col items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-card sm:flex-row sm:items-center sm:p-5 [&>svg]:size-6 [&>svg]:shrink-0",
      className,
    )}
  >
    {icon}
    <div className="min-w-0 flex-1">
      <h2 className="font-bold text-foreground">{title}</h2>
      <p className="text-sm text-foreground/80">{children}</p>
    </div>
    <Button asChild variant="outline">
      <Link href={action.href}>{action.label}</Link>
    </Button>
  </section>
);
