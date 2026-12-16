"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FC, useEffect } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { showDesktopNotification } from "./desktop";

const notificationFrame = z.object({
  id: z.string(),
  title: z.string(),
  message: z.string(),
});

interface Props {
  unread: number;
}

export const LiveBell: FC<Props> = ({ unread }) => {
  const router = useRouter();

  useEffect(() => {
    const source = new EventSource("/api/notifications/stream");

    source.addEventListener("ready", () => {
      router.refresh();
    });

    source.addEventListener("notification", (event) => {
      if (!(event instanceof MessageEvent) || typeof event.data !== "string") {
        return;
      }

      const parsed = notificationFrame.safeParse(JSON.parse(event.data));

      if (!parsed.success) {
        return;
      }

      const notification = parsed.data;

      const open = () => {
        router.push("/notifications");
      };

      toast(notification.title, {
        id: notification.id,
        description: notification.message,
        action: {
          label: "Open",
          onClick: open,
        },
      });

      showDesktopNotification(notification, open);
      router.refresh();
    });

    return () => {
      source.close();
    };
  }, [router]);

  const label = unread > 0 ? `Notifications, ${unread} unread` : "Notifications, none unread";

  return (
    <Link
      href="/notifications"
      aria-label={label}
      className="relative inline-flex size-11 items-center justify-center rounded-xl text-white/85 hover:bg-white/10 hover:text-white"
    >
      <Bell aria-hidden="true" className="size-5" />
      {unread > 0 && (
        <span className="absolute top-1 right-1 inline-flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-4 font-bold text-primary-foreground">
          {Math.min(unread, 99)}
        </span>
      )}
    </Link>
  );
};
