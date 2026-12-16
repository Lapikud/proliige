"use client";

import { LogOut } from "lucide-react";
import type { ComponentProps, FC } from "react";
import { logoutAction } from "~/actions/auth";
import { errorToast } from "~/lib/errorToast";
import { useAction } from "~/lib/form";
import { forgetThisBrowser } from "../notifications/desktop";
import { Button } from "../ui/button";

export const SignOutButton: FC<{
  className?: string;
  variant?: ComponentProps<typeof Button>["variant"];
  iconOnly?: boolean;
}> = ({ className, variant, iconOnly = false }) => {
  const { run, pending } = useAction(logoutAction, {
    onError: errorToast,
  });

  return (
    <Button
      size={iconOnly ? "icon" : "sm"}
      aria-label={iconOnly ? "Sign out" : undefined}
      title={iconOnly ? "Sign out" : undefined}
      variant={variant ?? "ghost"}
      className={className}
      pending={pending}
      onClick={() => {
        void forgetThisBrowser()
          .catch(() => undefined)
          .finally(() => {
            run({});
          });
      }}
    >
      <LogOut aria-hidden />
      {!iconOnly && (pending ? "Signing out…" : "Sign out")}
    </Button>
  );
};
