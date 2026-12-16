import { ExternalLink } from "lucide-react";
import Link from "next/link";
import type { FC } from "react";
import { env } from "~/env.config";
import { SignOutButton } from "~/components/auth/signOutButton";
import { DesktopNotifications } from "~/components/notifications/desktop";
import { Card, CardContent, CardTitle } from "~/components/ui/card";

export const SettingsCard: FC = () => {
  const ipaUrl = new URL(`https://${env.FREEIPA_SERVER}`);

  return (
    <Card>
      <CardContent className="flex flex-col items-start gap-4">
        <CardTitle>Settings</CardTitle>
        <section className="w-full">
          <h3 className="mb-2 text-sm font-bold">Notifications</h3>
          <DesktopNotifications vapidPublicKey={env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null} />
        </section>
        <Link
          href={ipaUrl.href}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 text-sm font-bold text-foreground underline underline-offset-4"
        >
          Manage your account (FreeIPA)
          <ExternalLink aria-hidden="true" className="size-4" />
        </Link>
        <SignOutButton variant="outline" />
      </CardContent>
    </Card>
  );
};
