import Image from "next/image";
import Link from "next/link";
import type { FC } from "react";
import { userCanReviewProofs } from "~/domain/rules";
import { proofService } from "~/infra";
import { navItemsFor } from "~/lib/navigation";
import { getUser } from "~/lib/user";
import { SignOutButton } from "./auth/signOutButton";
import { HeaderNav, TabBar } from "./navLinks";
import { NotificationBell } from "./notifications/bell";
import { UserAvatar } from "./ui/avatar";
import { Button } from "./ui/button";

export const Navbar: FC = async () => {
  const user = await getUser();

  const [reviewRequests, pendingProofs] = userCanReviewProofs(user)
    ? await Promise.all([
        proofService.countMyReviewRequests(user),
        proofService.countPendingProofs(user),
      ])
    : [0, 0];

  const items = navItemsFor(user, reviewRequests, pendingProofs);

  return (
    <>
      <div className="sticky top-0 z-50">
        <header className="relative bg-ink pt-safe-area-top text-white">
          <div className="relative z-10 mx-auto flex h-16 w-full max-w-5xl items-center gap-4 px-4 sm:px-6 md:h-(--nav-h) 2xl:max-w-6xl">
            <Link href="/" className="shrink-0 rounded-lg">
              <Image
                src="/brand/lapikud-logo-light.svg"
                alt="Lapikud"
                width={98}
                height={36}
                priority
                unoptimized
                className="h-8 w-auto md:h-9"
              />
            </Link>

            <HeaderNav items={items} />

            <div className="ml-auto flex items-center gap-1 sm:gap-2">
              {user ? (
                <>
                  <NotificationBell user={user} />
                  <Link
                    href={`/users/${user.id}`}
                    className="hidden items-center gap-2 rounded-full py-1 pr-3 pl-1 text-sm font-bold hover:bg-white/10 lg:inline-flex"
                  >
                    <UserAvatar
                      name={user.displayName}
                      className="size-8 bg-primary text-primary-foreground"
                    />
                    {user.displayName}
                  </Link>
                  <Link
                    href={`/users/${user.id}`}
                    aria-label="View your profile"
                    className="rounded-full p-1.5 lg:hidden"
                  >
                    <UserAvatar
                      name={user.displayName}
                      className="size-8 bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2 ring-offset-foreground"
                    />
                  </Link>
                  <SignOutButton
                    iconOnly
                    className="hidden text-white hover:bg-white/10 md:inline-flex"
                  />
                </>
              ) : (
                <Button asChild size="sm" variant="outline" className="hidden md:inline-flex">
                  <Link href="/login">Sign in</Link>
                </Button>
              )}
            </div>
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-y-0 right-0 hidden w-28 bg-stripes-wide xl:block"
          />
        </header>
        <div aria-hidden="true" className="h-1.5 bg-stripes md:hidden" />
      </div>
      <TabBar items={items} />
    </>
  );
};
